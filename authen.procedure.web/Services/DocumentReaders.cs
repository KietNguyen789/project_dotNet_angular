using ClosedXML.Excel;
using DocumentFormat.OpenXml;
using DocumentFormat.OpenXml.Packaging;
using DocumentFormat.OpenXml.Wordprocessing;
using System.IO.Compression;

namespace authen.procedure.web.Services
{
    // Takes the lines out of one file format and tells which ones are headings (Strategy).
    // Location is "page 3" or "sheet Data", and empty when the format has neither.
    // To support a new format, add a reader to DocumentReaders.All.
    public interface IDocumentReader
    {
        string Extension { get; }
        IEnumerable<DocumentLine> Read(byte[] content);
    }

    public static class DocumentReaders
    {
        public static readonly IReadOnlyDictionary<string, IDocumentReader> All =
            new IDocumentReader[] { new PdfTextReader(), new WordTextReader(), new ExcelTextReader() }
                .ToDictionary(r => r.Extension);
    }

    public sealed class WordTextReader : IDocumentReader
    {
        public string Extension => "docx";

        public IEnumerable<DocumentLine> Read(byte[] content)
        {
            OfficeFile.CheckSize(content);
            using var document = WordprocessingDocument.Open(new MemoryStream(content), false);
            var main = document.MainDocumentPart;
            if (main?.Document?.Body == null) yield break;

            var styles = main.StyleDefinitionsPart?.Styles?.Elements<Style>()
                .Where(s => s.StyleId?.Value != null)
                .GroupBy(s => s.StyleId!.Value!).ToDictionary(g => g.Key, g => g.First())
                ?? new Dictionary<string, Style>();
            foreach (var line in Lines(main.Document.Body, styles))
                yield return line;
        }

        // One line per paragraph, and one line per table row so the cells of a row stay together.
        private static IEnumerable<DocumentLine> Lines(OpenXmlElement parent, Dictionary<string, Style> styles)
        {
            foreach (var element in parent.ChildElements)
            {
                if (element is Paragraph paragraph)
                {
                    var level = StyleLevel(paragraph, styles);
                    foreach (var part in TextOf(paragraph).Split('\n').Select(t => t.Normalize().Trim()))
                        if (part.Length > 0)
                            yield return new DocumentLine("", part, level > 0 ? level : TextLevel(part, paragraph));
                }
                else if (element is TableRow row)
                    yield return new DocumentLine("", string.Join(" | ", row.Descendants<TableCell>()
                        .Select(cell => string.Join(' ', cell.Elements<Paragraph>().Select(TextOf)))).Normalize());
                else
                    foreach (var line in Lines(element, styles)) yield return line;
            }
        }

        // "Heading 1" is 1. The level is in the paragraph itself, in its style, or in the style
        // that one is based on.
        private static int StyleLevel(Paragraph paragraph, Dictionary<string, Style> styles)
        {
            var outline = paragraph.ParagraphProperties?.OutlineLevel?.Val?.Value;
            var id = paragraph.ParagraphProperties?.ParagraphStyleId?.Val?.Value;
            for (var depth = 0; outline == null && id != null && depth < 10 && styles.TryGetValue(id, out var style); depth++)
            {
                if (style.StyleName?.Val?.Value is "Title" or "title") return 1;
                outline = style.StyleParagraphProperties?.OutlineLevel?.Val?.Value;
                id = style.BasedOn?.Val?.Value;
            }
            // 9 means "body text".
            return outline is >= 0 and < 9 ? outline.Value + 1 : 0;
        }

        // Many documents have no styles: the headings are only typed, or made bold.
        private static int TextLevel(string text, Paragraph paragraph)
        {
            var level = HeadingRules.KeywordLevel(text, out _);
            if (level == 0) level = HeadingRules.ShapeLevel(text);
            if (level > 0 || !HeadingRules.LooksLikeHeading(text)) return level;
            var runs = paragraph.Elements<Run>().Where(r => r.InnerText.Trim().Length > 0).ToList();
            var isBold = runs.Count > 0 && runs.All(r => r.RunProperties?.Bold is { } bold && (bold.Val?.Value ?? true));
            return isBold ? HeadingRules.BoldLevel : 0;
        }

        private static string TextOf(OpenXmlElement paragraph) =>
            string.Concat(paragraph.Descendants().Select(e => e switch
            {
                // A text box is stored twice; the fallback is the copy for old versions of Word.
                Text text when !text.Ancestors<AlternateContentFallback>().Any() => text.Text,
                TabChar => "\t",
                Break => "\n",
                _ => ""
            }));
    }

    public sealed class ExcelTextReader : IDocumentReader
    {
        public string Extension => "xlsx";

        public IEnumerable<DocumentLine> Read(byte[] content)
        {
            OfficeFile.CheckSize(content);
            using var workbook = new XLWorkbook(new MemoryStream(content));
            foreach (var sheet in workbook.Worksheets)
                foreach (var line in Lines(sheet))
                    yield return new DocumentLine($"sheet {sheet.Name}", line.Normalize().ReplaceLineEndings(" "));
        }

        // The first row is taken as the header and repeated in every line ("Price: 100 | Stock: 5"),
        // so every row makes sense alone: it is a chunk of its own.
        private static IEnumerable<string> Lines(IXLWorksheet sheet)
        {
            Dictionary<int, string>? headers = null;
            foreach (var row in sheet.RowsUsed())
            {
                var cells = row.CellsUsed().Select(c => (Column: c.Address.ColumnNumber, Text: TextOf(c))).ToList();
                if (headers == null)
                {
                    headers = cells.ToDictionary(c => c.Column, c => c.Text);
                    yield return string.Join(" | ", cells.Select(c => c.Text));
                }
                else
                    yield return string.Join(" | ", cells.Select(c =>
                        headers.TryGetValue(c.Column, out var header) ? $"{header}: {c.Text}" : c.Text));
            }
        }

        // The stored result of a formula: calculating it again could fail on an unknown function.
        private static string TextOf(IXLCell cell) =>
            cell.HasFormula ? cell.CachedValue.ToString() : cell.GetFormattedString();
    }

    internal static class OfficeFile
    {
        private const long MaxUnpackedBytes = 100 * 1024 * 1024;

        // docx and xlsx are zip files: a small upload can unpack to more memory than the server has.
        public static void CheckSize(byte[] content)
        {
            using var zip = new ZipArchive(new MemoryStream(content));
            if (zip.Entries.Sum(e => e.Length) > MaxUnpackedBytes)
                throw new InvalidDataException("The unpacked file is too large.");
        }
    }
}

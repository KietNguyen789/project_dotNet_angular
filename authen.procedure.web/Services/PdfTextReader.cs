using System.Text.RegularExpressions;
using UglyToad.PdfPig;
using UglyToad.PdfPig.Content;
using UglyToad.PdfPig.DocumentLayoutAnalysis.TextExtractor;

namespace authen.procedure.web.Services
{
    // A PDF has no headings and no paragraphs, only letters at a place. Headings are found by their
    // words, their size and their weight, and the lines of a paragraph are joined again.
    public sealed class PdfTextReader : IDocumentReader
    {
        private const double LargerThanBody = 1.1;
        private const int LowestSizeLevel = 3;
        private const int FullLineLength = 60;
        private const string EndMarks = ".!?;:…。！？";
        private static readonly Regex ListItem = new(@"^(?:[-–•*+▪●]|\p{Ll}[.)]|\d{1,2}[.)])\s", RegexOptions.Compiled);
        private static readonly Regex PageNumber = new(@"^(?i:trang|page)?\s*[-–]?\s*\d+(?:\s*[/|]\s*\d+)?\s*[-–]?$", RegexOptions.Compiled);

        private sealed record PrintedLine(int Page, string Text, double Size, bool IsBold);

        public string Extension => "pdf";

        public IEnumerable<DocumentLine> Read(byte[] content)
        {
            var lines = ReadLines(content);
            if (lines.Count == 0) return Array.Empty<DocumentLine>();

            // The size most of the text has is the one of the content; what is larger is a heading.
            var bodySize = lines.GroupBy(l => l.Size).MaxBy(g => g.Sum(l => l.Text.Length))!.Key;
            var headingSizes = lines.Select(l => l.Size).Where(s => s >= bodySize * LargerThanBody)
                .Distinct().OrderDescending().ToList();

            var result = new List<DocumentLine>();
            foreach (var line in lines)
            {
                var location = $"page {line.Page}";
                var keywordLevel = HeadingRules.KeywordLevel(line.Text, out _);
                var level = keywordLevel > 0 ? keywordLevel : 0;
                if (level == 0 && HeadingRules.LooksLikeHeading(line.Text))
                {
                    var size = headingSizes.IndexOf(line.Size);
                    level = size >= 0 ? Math.Min(size + 1, LowestSizeLevel)
                        : HeadingRules.ShapeLevel(line.Text) is > 0 and var shape ? shape
                        : line.IsBold ? HeadingRules.BoldLevel : 0;
                }
                if (level == 0 && result.Count > 0 && GoesOn(result[^1], line.Text))
                    result[^1] = result[^1] with { Text = result[^1].Text + " " + line.Text };
                else
                    result.Add(new DocumentLine(location, line.Text, level));
            }
            return result;
        }

        // The next line belongs to the same paragraph (or heading) when it starts in lower case, or
        // when the line before it is content, long, and has no end mark.
        private static bool GoesOn(DocumentLine previous, string next) =>
            !ListItem.IsMatch(next) && !EndMarks.Contains(previous.Text[^1])
            && (char.IsLower(next[0]) || (previous.Level == 0 && previous.Text.Length >= FullLineLength));

        private static List<PrintedLine> ReadLines(byte[] content)
        {
            var lines = new List<PrintedLine>();
            var length = 0;
            using var document = PdfDocument.Open(content);
            foreach (var page in document.GetPages())
            {
                // One line more than allowed, so the caller sees that the text was cut.
                if (length > DocumentQaService.MaxTextLength) break;
                // The text is made from the letters in this order, so both can be read side by side.
                var letters = page.Letters.Where(l => !string.IsNullOrWhiteSpace(l.Value)).ToList();
                var next = 0;
                foreach (var raw in ContentOrderTextExtractor.GetText(page).Split('\n'))
                {
                    var text = raw.Normalize().Trim();
                    if (text.Length == 0) continue;
                    var ofLine = TakeLetters(letters, ref next, raw.Count(c => !char.IsWhiteSpace(c)));
                    lines.Add(new PrintedLine(page.Number, text,
                        ofLine.Count == 0 ? 0 : Math.Round(ofLine.GroupBy(l => l.PointSize).MaxBy(g => g.Count())!.Key, 1),
                        ofLine.Count > 0 && ofLine.All(IsBold)));
                    length += text.Length;
                }
            }
            return WithoutRunningTitles(lines);
        }

        private static List<Letter> TakeLetters(List<Letter> letters, ref int next, int characters)
        {
            var taken = new List<Letter>();
            while (characters > 0 && next < letters.Count)
            {
                var letter = letters[next++];
                taken.Add(letter);
                characters -= letter.Value.Count(c => !char.IsWhiteSpace(c));
            }
            return taken;
        }

        private static bool IsBold(Letter letter) =>
            letter.FontDetails.IsBold || letter.FontName?.Contains("bold", StringComparison.OrdinalIgnoreCase) == true;

        // The title at the top of every page would end the section that goes on below it.
        private static List<PrintedLine> WithoutRunningTitles(List<PrintedLine> lines)
        {
            var pages = lines.Select(l => l.Page).Distinct().Count();
            var repeated = lines.GroupBy(l => l.Text)
                .Where(g => g.Select(l => l.Page).Distinct().Count() is >= 3 and var count && count * 2 > pages)
                .Select(g => g.Key).ToHashSet();
            return lines.Where(l => !repeated.Contains(l.Text) && !PageNumber.IsMatch(l.Text)).ToList();
        }
    }
}

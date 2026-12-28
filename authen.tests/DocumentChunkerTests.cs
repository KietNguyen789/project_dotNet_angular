using authen.procedure.web.Services;
using DocumentFormat.OpenXml;
using DocumentFormat.OpenXml.Packaging;
using DocumentFormat.OpenXml.Wordprocessing;
using UglyToad.PdfPig.Core;
using UglyToad.PdfPig.Fonts.Standard14Fonts;
using UglyToad.PdfPig.Writer;
using Xunit;

namespace authen.tests
{
    public class DocumentChunkerTests
    {
        private static DocumentLine Typed(string text) => new("", text,
            HeadingRules.KeywordLevel(text, out _) is > 0 and var level ? level : HeadingRules.ShapeLevel(text));

        private static List<DocumentChunk> Split(params string[] lines) => DocumentChunker.Split(lines.Select(Typed));

        [Fact]
        public void Chunk_is_the_smallest_section_with_the_path_of_its_headings()
        {
            var chunks = Split(
                "Chương I", "QUY ĐỊNH CHUNG",
                "Điều 1. Phạm vi", "Áp dụng cho nhân viên.",
                "Chương II", "NGHỈ PHÉP",
                "Điều 2. Nghỉ phép", "Mọi nhân viên đều có phép.",
                "2.1 Số ngày", "Mỗi năm 12 ngày.",
                "2.2 Thủ tục", "Gửi đơn trước 3 ngày.",
                "Điều 3. Hiệu lực", "Có hiệu lực ngay.");
            Assert.Equal(new[]
            {
                ("Chương I QUY ĐỊNH CHUNG > Điều 1. Phạm vi", "Áp dụng cho nhân viên."),
                ("Chương II NGHỈ PHÉP > Điều 2. Nghỉ phép", "Mọi nhân viên đều có phép."),
                ("Chương II NGHỈ PHÉP > Điều 2. Nghỉ phép > 2.1 Số ngày", "Mỗi năm 12 ngày."),
                ("Chương II NGHỈ PHÉP > Điều 2. Nghỉ phép > 2.2 Thủ tục", "Gửi đơn trước 3 ngày."),
                ("Chương II NGHỈ PHÉP > Điều 3. Hiệu lực", "Có hiệu lực ngay.")
            }, chunks.Select(c => (c.Heading, c.Text)));
        }

        [Fact]
        public void Section_is_never_cut_by_its_length()
        {
            var content = Enumerable.Range(1, 500).Select(i => $"Nội dung thứ {i} của điều khoản này.").ToArray();
            var chunk = Assert.Single(Split(content.Prepend("Điều 1. Nội dung").ToArray()));
            Assert.Equal(string.Join('\n', content), chunk.Text);
        }

        [Fact]
        public void Lines_that_only_look_like_headings_stay_in_the_content()
        {
            var chunk = Assert.Single(Split("Điều 1. Nội thất", "Căn hộ có:", "1. Tủ lạnh", "2. Máy giặt"));
            Assert.Equal("Căn hộ có:\n1. Tủ lạnh\n2. Máy giặt", chunk.Text);
            Assert.Equal(0, HeadingRules.KeywordLevel("Điều 5 và Điều 6 không áp dụng", out _));
            Assert.Equal(0, HeadingRules.ShapeLevel("1. Bên A trả tiền điện."));

            // Heading and content on one line.
            var clause = Assert.Single(Split("Điều 2. Bên B trả tiền điện, nước."));
            Assert.Equal(("Điều 2", "Bên B trả tiền điện, nước."), (clause.Heading, clause.Text));
        }

        [Fact]
        public void Without_headings_every_paragraph_is_a_chunk()
        {
            Assert.Equal(new[] { "Đoạn một.", "Đoạn hai." }, Split("Đoạn một.", "Đoạn hai.").Select(c => c.Text));
            Assert.Empty(DocumentChunker.Split(Array.Empty<DocumentLine>()));
        }

        [Fact]
        public void Word_styles_and_bold_lines_are_headings()
        {
            using var stream = new MemoryStream();
            using (var document = WordprocessingDocument.Create(stream, WordprocessingDocumentType.Document))
            {
                var main = document.AddMainDocumentPart();
                main.AddNewPart<StyleDefinitionsPart>().Styles = new Styles(
                    new Style(new StyleName { Val = "heading 1" }, new StyleParagraphProperties(new OutlineLevel { Val = 0 })) { StyleId = "H1" },
                    new Style(new StyleName { Val = "mine" }, new BasedOn { Val = "H1" }) { StyleId = "Mine" });
                main.Document = new Document(new Body(
                    Line("Giới thiệu", "H1"), Line("Nội dung một"),
                    Line("Bảng giá", "Mine"), Line("Ghi chú", bold: true), Line("Nội dung hai")));
            }
            var chunks = DocumentChunker.Split(new WordTextReader().Read(stream.ToArray()));
            Assert.Equal(new[] { ("Giới thiệu", "Nội dung một"), ("Bảng giá > Ghi chú", "Nội dung hai") },
                chunks.Select(c => (c.Heading, c.Text)));

            static Paragraph Line(string text, string? style = null, bool bold = false) => new(
                new ParagraphProperties(style == null ? Array.Empty<OpenXmlElement>() : new[] { new ParagraphStyleId { Val = style } }),
                new Run(new RunProperties(bold ? new[] { new Bold() } : Array.Empty<OpenXmlElement>()), new Text(text)));
        }

        [Fact]
        public void Pdf_headings_are_found_by_size_and_a_section_goes_on_over_pages()
        {
            var builder = new PdfDocumentBuilder();
            var font = builder.AddStandard14Font(Standard14Font.Helvetica);
            void Page(params (string Text, double Size)[] lines)
            {
                var page = builder.AddPage(UglyToad.PdfPig.Content.PageSize.A4);
                for (var i = 0; i < lines.Length; i++)
                    page.AddText(lines[i].Text, lines[i].Size, new PdfPoint(40, 780 - 30 * i), font);
            }
            Page(("ACME Ltd", 11), ("Handbook", 20), ("Leave", 16), ("Every employee has twelve days of", 11), ("leave a year.", 11));
            Page(("ACME Ltd", 11), ("Ask the manager first.", 11), ("Pay", 16), ("Paid on day ten.", 11));
            Page(("ACME Ltd", 11), ("Bonus in December.", 11), ("Page 3", 11));

            Assert.Equal(new[]
            {
                ("Handbook > Leave", "page 1 - page 2", "Every employee has twelve days of leave a year.\nAsk the manager first."),
                ("Handbook > Pay", "page 2 - page 3", "Paid on day ten.\nBonus in December.")
            }, DocumentChunker.Split(new PdfTextReader().Read(builder.Build())).Select(c => (c.Heading, c.Location, c.Text)));
        }
    }
}

using authen.procedure.data.Models;
using authen.procedure.web.Services;
using ClosedXML.Excel;
using DocumentFormat.OpenXml;
using DocumentFormat.OpenXml.Packaging;
using DocumentFormat.OpenXml.Wordprocessing;
using Microsoft.Extensions.Logging.Abstractions;
using System.Runtime.CompilerServices;
using UglyToad.PdfPig.Core;
using UglyToad.PdfPig.Fonts.Standard14Fonts;
using UglyToad.PdfPig.Writer;
using Xunit;

namespace authen.tests
{
    public class DocumentQaTests
    {
        private sealed class FakeModel : IChatResponder
        {
            public string Answer = "";
            public ChatContext? Seen;

            public async IAsyncEnumerable<string> AnswerAsync(
                ChatContext context, [EnumeratorCancellation] CancellationToken token)
            {
                Seen = context;
                await Task.Yield();
                if (Answer.Length == 0) throw new HttpRequestException("model down");
                yield return Answer;
            }
        }

        private readonly FakeModel _model = new();
        private readonly Dictionary<string, byte[]> _files = new();
        private readonly List<DocumentHeader> _headers = new();
        private readonly DocumentQaService _service;
        private int _loads;

        public DocumentQaTests() => _service = new DocumentQaService(
            new ChatService(_model, new PassageResponder(), NullLogger<ChatService>.Instance),
            NullLogger<DocumentQaService>.Instance);

        private void Add(string name, string extension, byte[] content)
        {
            var id = $"document-{_headers.Count}";
            _files[id] = content;
            _headers.Add(new DocumentHeader { id = id, name = name, extension = extension, updatedAt = DateTime.UnixEpoch });
        }

        private Task<DocumentAnswerDto> Ask(string question) => _service.AskAsync(question, "vi", _headers,
            (id, _) => { _loads++; return Task.FromResult<byte[]?>(_files[id]); }, default);

        private Task<DocumentSearchDto> Search(string question) => _service.SearchAsync(question, _headers,
            (id, _) => Task.FromResult<byte[]?>(_files[id]), default);

        private static byte[] Pdf(params string[] pages)
        {
            var builder = new PdfDocumentBuilder();
            var font = builder.AddStandard14Font(Standard14Font.Helvetica);
            foreach (var text in pages)
            {
                var page = builder.AddPage(UglyToad.PdfPig.Content.PageSize.A4);
                if (text.Length > 0) page.AddText(text, 12, new PdfPoint(40, 700), font);
            }
            return builder.Build();
        }

        private static byte[] Word(params OpenXmlElement[] elements)
        {
            using var stream = new MemoryStream();
            using (var document = WordprocessingDocument.Create(stream, WordprocessingDocumentType.Document))
                document.AddMainDocumentPart().Document = new Document(new Body(elements));
            return stream.ToArray();
        }

        private static Paragraph Line(string text) => new(new Run(new Text(text)));

        [Fact]
        public async Task Answer_names_the_file_and_the_page_it_came_from()
        {
            Add("Lease", "pdf", Pdf("The deposit is two months of rent.", "The tenant may keep one small dog."));
            _model.Answer = "One small dog [1].";
            var result = await Ask("May I keep a dog?");
            Assert.Equal("model", result.strSource);
            var source = Assert.Single(result.arrSources);
            Assert.Equal("page 2", source.strLocation);
            Assert.Contains("small dog", source.strText);
        }

        [Fact]
        public async Task Question_without_accents_finds_the_right_document_when_the_model_is_down()
        {
            Add("Nội quy", "docx", Word(Line("Giờ làm việc bắt đầu lúc 8 giờ sáng.")));
            Add("Hợp đồng", "docx", Word(Line("Tiền đặt cọc là 20 triệu đồng.")));
            var result = await Ask("tien dat coc bao nhieu");
            Assert.Equal("rules", result.strSource);
            Assert.Contains("20 triệu", result.strAnswer);
            Assert.Equal("Hợp đồng", result.arrSources[0].strDocName);
        }

        [Fact]
        public async Task Search_returns_only_the_related_passages_and_never_calls_the_model()
        {
            Add("Nội quy", "docx", Word(Line("Giờ làm việc bắt đầu lúc 8 giờ sáng. Nhân viên thanh toán tiền ăn.")));
            Add("Hợp đồng", "docx", Word(Line("Chậm thanh toán bị phạt 5% mỗi tháng.")));
            Add("Ảnh", "png", new byte[] { 1 });
            _model.Answer = "must not be used";

            var result = await Search("cham thanh toan bi phat bao nhieu");
            var source = Assert.Single(result.arrSources);
            Assert.Equal((1, "Hợp đồng"), (source.intNumber, source.strDocName));
            Assert.Equal("Ảnh", Assert.Single(result.arrWarnings).strDocName);
            Assert.Empty((await Search("xyz")).arrSources);
            Assert.Null(_model.Seen);
        }

        [Theory]
        [InlineData("cham thanh toan phat bao nhieu", "Nếu chậm thanh toán, bên B chịu phạt 5% mỗi tháng.")]
        [InlineData("co duoc nuoi cho khong", "Bên B được nuôi một con chó nhỏ.")]
        [InlineData("Diện tích căn hộ?", "Căn hộ có diện tích 75 mét vuông.")]
        public async Task Search_leaves_out_the_other_sentences_of_a_passage(string question, string expected)
        {
            Add("Hợp đồng", "docx", Word(
                Line("Căn hộ có diện tích 75 mét vuông. Bên B được nuôi một con chó nhỏ."),
                Line("Giá thuê là 15.000.000 đồng. Nếu chậm thanh toán, bên B chịu phạt 5% mỗi tháng. Bên A giữ chìa khóa dự phòng.")));
            Assert.Equal(expected, Assert.Single((await Search(question)).arrSources).strText);
        }

        [Fact]
        public async Task Search_returns_a_whole_section_when_its_heading_is_asked_for()
        {
            Add("Hợp đồng", "docx", Word(Line("Điều 1. Giá thuê"), Line("Mỗi tháng 15 triệu đồng."),
                Line("Điều 2. Trách nhiệm của bên B"), Line("Giữ vệ sinh chung. Không cho thuê lại.")));
            var source = Assert.Single((await Search("trach nhiem ben B")).arrSources);
            Assert.Equal("Điều 2. Trách nhiệm của bên B", source.strHeading);
            Assert.Equal("Giữ vệ sinh chung.\nKhông cho thuê lại.", source.strText);
        }

        [Fact]
        public void Numbers_and_short_words_do_not_end_a_sentence() =>
            Assert.Equal(new[] { "Điều 5. Tại TP. Hồ Chí Minh bị phạt 5%.", "Tên: Laptop | Giá: 990" },
                DocumentSearch.SplitSentences("Điều 5. Tại TP. Hồ Chí Minh bị phạt 5%.\nTên: Laptop | Giá: 990"));

        [Fact]
        public void Table_rows_of_word_and_excel_keep_their_meaning()
        {
            var table = new Table(new TableRow(new TableCell(Line("Laptop")), new TableCell(Line("990"))));
            Assert.Equal("Laptop | 990", Assert.Single(new WordTextReader().Read(Word(table))).Text);

            using var workbook = new XLWorkbook();
            var sheet = workbook.AddWorksheet("Stock");
            sheet.Cell("A1").Value = "Name"; sheet.Cell("B1").Value = "Price";
            sheet.Cell("A2").Value = "Laptop"; sheet.Cell("B2").FormulaA1 = "900+90";
            using var stream = new MemoryStream();
            workbook.SaveAs(stream, new SaveOptions { EvaluateFormulasBeforeSaving = true });
            var rows = new ExcelTextReader().Read(stream.ToArray()).ToList();
            Assert.Equal(2, rows.Count);
            Assert.Equal(("sheet Stock", "Name: Laptop | Price: 990"), (rows[1].Location, rows[1].Text));
        }

        [Fact]
        public async Task Files_without_text_are_reported_and_do_not_stop_the_others()
        {
            Add("Photo", "png", new byte[] { 1 });
            Add("Broken", "pdf", new byte[] { 1, 2, 3 });
            Add("Scan", "pdf", Pdf(""));
            Add("Blank", "docx", Array.Empty<byte>());
            Assert.Equal("", (await Ask("dog")).strAnswer);
            Add("Lease", "pdf", Pdf("One small dog."));
            var result = await Ask("dog");
            Assert.Contains("small dog", result.strAnswer);
            Assert.Equal(new[] { "Photo", "Broken", "Scan", "Blank" }, result.arrWarnings.Select(w => w.strDocName));
        }

        [Fact]
        public async Task File_is_read_once_until_the_document_changes()
        {
            Add("Lease", "pdf", Pdf("One small dog."));
            await Ask("dog");
            await Ask("dog");
            Assert.Equal(1, _loads);

            _files["document-0"] = Pdf("Two large cats.");
            _headers[0].updatedAt = DateTime.UnixEpoch.AddDays(1);
            Assert.Contains("large cats", (await Ask("cats")).strAnswer);
        }

        [Fact]
        public async Task Long_section_sends_only_its_related_sentences_to_the_model()
        {
            var lines = Enumerable.Range(1, 2000).Select(i => Line($"Clause {i} is about ordinary matters."))
                .Prepend(Line("Article 1. General terms"))
                .Append(Line("The penalty for late payment is five percent."));
            Add("Contract", "docx", Word(lines.ToArray<OpenXmlElement>()));
            _model.Answer = "Five percent.";
            await Ask("penalty for late payment");
            var passage = Assert.Single(_model.Seen!.Passages);
            Assert.Equal("The penalty for late payment is five percent.", passage.Text);
            Assert.Equal("Article 1. General terms", passage.Heading);

            // Nothing matches: the beginning is sent, but never more than the model can read.
            await Ask("xyz");
            Assert.InRange(_model.Seen!.Passages.Sum(p => p.Text.Length), 1000, 7200);
        }

        [Fact]
        public void Prompt_carries_the_passages_without_personal_data()
        {
            var context = new ChatContext("Who?", "vi", Array.Empty<ChatTurn>(), Array.Empty<DocumentSummary>())
            {
                Passages = new[] { new DocumentPassage("id", "Lease", "page 2", "Write to an@mail.com about the dog.", Heading: "Pets") }
            };
            var prompt = string.Join("\n", DocumentPrompt.BuildHistory(context, new PiiMasker()).Select(m => m.Content));
            Assert.Contains("[1] Lease, Pets, page 2", prompt);
            Assert.Contains("about the dog", prompt);
            Assert.DoesNotContain("an@mail.com", prompt);
        }
    }
}

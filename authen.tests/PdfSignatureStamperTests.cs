using authen.procedure.web.Services;
using PdfSharp.Pdf;
using PdfSharp.Pdf.IO;
using Xunit;

namespace authen.tests
{
    public class PdfSignatureStamperTests
    {
        // 2x1 px PNG
        internal const string Png =
            "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==";

        private static byte[] CreatePdf(int pages)
        {
            using var document = new PdfDocument();
            for (var i = 0; i < pages; i++) document.AddPage();
            using var stream = new MemoryStream();
            document.Save(stream, false);
            return stream.ToArray();
        }

        private static int CountImages(PdfPage page) =>
            page.Resources.Elements.GetDictionary("/XObject")?.Elements.Count ?? 0;

        [Fact]
        public void Signature_is_drawn_on_the_last_page_only()
        {
            Assert.True(PdfSignatureStamper.TryStamp(CreatePdf(3), Png, out var stamped, out var error), error);
            using var result = PdfReader.Open(new MemoryStream(stamped), PdfDocumentOpenMode.Modify);
            Assert.Equal(3, result.PageCount);
            Assert.Equal(0, CountImages(result.Pages[0]));
            Assert.Equal(1, CountImages(result.Pages[2]));
        }

        [Theory]
        [InlineData("not base64!")]
        [InlineData("SGVsbG8gd29ybGQ=")] // valid base64, not a PNG
        public void Anything_but_a_png_is_refused(string signature)
        {
            Assert.False(PdfSignatureStamper.TryStamp(CreatePdf(1), signature, out _, out var error));
            Assert.Contains("PNG", error);
        }

        [Fact]
        public void Damaged_pdf_is_refused_without_an_exception()
        {
            Assert.False(PdfSignatureStamper.TryStamp(new byte[] { 1, 2, 3 }, Png, out var stamped, out var error));
            Assert.Empty(stamped);
            Assert.NotEmpty(error);
        }
    }
}

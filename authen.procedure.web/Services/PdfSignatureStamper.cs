using PdfSharp.Drawing;
using PdfSharp.Pdf;
using PdfSharp.Pdf.IO;

namespace authen.procedure.web.Services
{
    // Draws the signature image at the bottom right of the last page.
    // This is a visible signature, not a cryptographic one.
    public static class PdfSignatureStamper
    {
        public const int MaxSignatureBytes = 512 * 1024;
        private const double MaxWidth = 180;
        private const double MaxHeight = 80;
        private const double Margin = 36; // half an inch: a PDF has 72 points per inch
        private static readonly byte[] PngHeader = { 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A };

        public static bool TryStamp(byte[] pdf, string signatureBase64, out byte[] stamped, out string error)
        {
            stamped = Array.Empty<byte>();
            error = "";

            var buffer = new byte[MaxSignatureBytes];
            if (!Convert.TryFromBase64String(signatureBase64, buffer, out var length) ||
                !buffer.AsSpan(0, length).StartsWith(PngHeader))
            {
                error = "The signature must be a PNG image of at most 512 KB.";
                return false;
            }

            try
            {
                using var document = PdfReader.Open(new MemoryStream(pdf), PdfDocumentOpenMode.Modify);
                using var image = XImage.FromStream(new MemoryStream(buffer, 0, length));
                var page = document.Pages[document.PageCount - 1];
                using (var graphics = XGraphics.FromPdfPage(page, XGraphicsPdfPageOptions.Append))
                {
                    var scale = Math.Min(MaxWidth / image.PixelWidth, MaxHeight / image.PixelHeight);
                    var width = image.PixelWidth * scale;
                    var height = image.PixelHeight * scale;
                    graphics.DrawImage(image,
                        graphics.PageSize.Width - width - Margin,
                        graphics.PageSize.Height - height - Margin,
                        width, height);
                }
                using var output = new MemoryStream();
                document.Save(output, false);
                stamped = output.ToArray();
                return true;
            }
            catch (Exception)
            {
                error = "This PDF cannot be signed. It may be damaged or protected by a password.";
                return false;
            }
        }
    }
}

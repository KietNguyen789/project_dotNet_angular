using authen.system.data.Models;
using ClosedXML.Excel;

namespace authen.system.web.Services
{
    // Reads and writes the user workbook. Export and import share the same first columns,
    // so an exported file can be edited and imported again.
    public static class UserWorkbook
    {
        public const string MimeType = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
        private static readonly string[] Headers =
            { "Email", "Full name", "Phone", "Gender", "Role", "Active", "Created (UTC)" };

        public static byte[] Write(IReadOnlyList<UserDto> users, IProgress<int>? progress = null)
        {
            using var book = new XLWorkbook();
            var sheet = book.Worksheets.Add("Users");
            for (var c = 0; c < Headers.Length; c++) sheet.Cell(1, c + 1).Value = Headers[c];

            for (var i = 0; i < users.Count; i++)
            {
                var user = users[i];
                var row = i + 2;
                // Values are written as text, never as formulas, so "=cmd" typed as a name stays harmless.
                sheet.Cell(row, 1).SetValue(user.email ?? "");
                sheet.Cell(row, 2).SetValue(user.fullName ?? "");
                sheet.Cell(row, 3).SetValue(user.phone_number ?? "");
                sheet.Cell(row, 4).SetValue(user.gender == 1 ? "male" : "female");
                sheet.Cell(row, 5).SetValue(user.role ?? "");
                sheet.Cell(row, 6).SetValue(user.isActive ? "yes" : "no");
                sheet.Cell(row, 7).SetValue(user.createdAt).Style.DateFormat.Format = "yyyy-mm-dd hh:mm";
                if (i % 100 == 0) progress?.Report(10 + 80 * i / users.Count);
            }

            var header = sheet.Range(1, 1, 1, Headers.Length);
            header.Style.Font.Bold = true;
            header.Style.Font.FontColor = XLColor.White;
            header.Style.Fill.BackgroundColor = XLColor.FromHtml("#4338CA");
            sheet.SheetView.FreezeRows(1);
            sheet.Range(1, 1, users.Count + 1, Headers.Length).SetAutoFilter();
            for (var c = 1; c <= Headers.Length; c++) sheet.Column(c).Width = c <= 2 ? 32 : 18;

            using var stream = new MemoryStream();
            book.SaveAs(stream);
            return stream.ToArray();
        }

        // Throws InvalidDataException with a message that is safe to show to the user.
        public static List<UserImportRow> Read(byte[] content)
        {
            XLWorkbook book;
            try { book = new XLWorkbook(new MemoryStream(content)); }
            catch (Exception ex) { throw new InvalidDataException("The file is not a valid .xlsx workbook.", ex); }

            using (book)
            {
                var sheet = book.Worksheets.First();
                for (var c = 0; c < 4; c++)
                    if (!sheet.Cell(1, c + 1).GetString().Trim().Equals(Headers[c], StringComparison.OrdinalIgnoreCase))
                        throw new InvalidDataException(
                            $"The first row must start with: {string.Join(", ", Headers.Take(4))}.");

                var rows = new List<UserImportRow>();
                var last = sheet.LastRowUsed()?.RowNumber() ?? 1;
                for (var r = 2; r <= last; r++)
                {
                    var row = new UserImportRow
                    {
                        intRowNumber = r,
                        strEmail = sheet.Cell(r, 1).GetString(),
                        strFullName = sheet.Cell(r, 2).GetString(),
                        strPhone = sheet.Cell(r, 3).GetString(),
                        strGender = sheet.Cell(r, 4).GetString()
                    };
                    if (string.IsNullOrWhiteSpace(row.strEmail + row.strFullName + row.strPhone)) continue;
                    if (rows.Count == UserImportRules.MaxRows)
                        throw new InvalidDataException($"The file may hold at most {UserImportRules.MaxRows} rows.");
                    rows.Add(row);
                }
                return rows;
            }
        }
    }
}

using authen.shop.data.Models;
using ClosedXML.Excel;
using System.Globalization;
using System.Text.RegularExpressions;

namespace authen.shop.web.Services
{
    // Reads the product workbook and writes an empty one to start from.
    public static class ProductWorkbook
    {
        public const string MimeType = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

        private const string Name = "Tên", Description = "Mô tả", Price = "Giá",
            Image = "Ảnh đại diện", Poster = "Người đăng", Stock = "Số lượng";
        private static readonly string[] Required = { Name, Description, Price, Image, Poster };

        // English headers work too.
        private static readonly Dictionary<string, string> Aliases = new(StringComparer.OrdinalIgnoreCase)
        {
            [Name] = Name, ["Name"] = Name,
            [Description] = Description, ["Description"] = Description,
            [Price] = Price, ["Price"] = Price,
            [Image] = Image, ["Image"] = Image,
            [Poster] = Poster, ["Posted by"] = Poster,
            [Stock] = Stock, ["Quantity"] = Stock
        };

        // "150000", "150.000", "150,000", with or without a currency at the end.
        private static readonly Regex PriceText =
            new(@"^(\d+|\d{1,3}([.,\s]\d{3})+)\s*(đ|₫|vnd|vnđ)?$", RegexOptions.Compiled | RegexOptions.IgnoreCase);

        public static byte[] WriteTemplate()
        {
            using var book = new XLWorkbook();
            var sheet = book.Worksheets.Add("Products");
            var headers = Required.Append(Stock).ToArray();
            for (var c = 0; c < headers.Length; c++) sheet.Cell(1, c + 1).Value = headers[c];
            sheet.Cell(2, 1).Value = "Áo thun cotton";
            sheet.Cell(2, 2).Value = "Vải cotton, form rộng";
            sheet.Cell(2, 3).Value = 150000;
            sheet.Cell(2, 4).Value = "https://example.com/ao-thun.jpg";
            sheet.Cell(2, 5).Value = "Shop A";
            sheet.Cell(2, 6).Value = 20;
            sheet.Row(1).Style.Font.Bold = true;
            sheet.Columns(1, headers.Length).Width = 26;
            using var stream = new MemoryStream();
            book.SaveAs(stream);
            return stream.ToArray();
        }

        // Throws ShopRuleException for a file that cannot be read at all;
        // a wrong value in one row becomes an error of that row in ProductRules.
        public static List<ProductImportRow> Read(byte[] content, int defaultStock)
        {
            XLWorkbook book;
            try { book = new XLWorkbook(new MemoryStream(content)); }
            catch (Exception) { throw new ShopRuleException(400, "RTXT_SHOP_IMPORT_ERR_FILE"); }

            using (book)
            {
                var sheet = book.Worksheets.First();
                var columns = ReadHeader(sheet);
                var rows = new List<ProductImportRow>();
                var last = sheet.LastRowUsed()?.RowNumber() ?? 1;
                for (var r = 2; r <= last; r++)
                {
                    IXLCell Cell(string header) => sheet.Cell(r, columns[header]);
                    if (Required.All(h => Cell(h).IsEmpty())) continue;
                    if (rows.Count == ProductRules.MaxRows)
                        throw new ShopRuleException(400, "RTXT_SHOP_IMPORT_ERR_ROWS");

                    rows.Add(new ProductImportRow
                    {
                        intRowNumber = r,
                        strName = Cell(Name).GetFormattedString(),
                        strDescription = Cell(Description).GetFormattedString(),
                        // 0 and -1 are refused by ProductRules, so an unreadable number is reported, not guessed.
                        dblPrice = ReadPrice(Cell(Price)) ?? 0,
                        strImageUrl = Cell(Image).GetFormattedString(),
                        strPoster = Cell(Poster).GetFormattedString(),
                        intStock = !columns.ContainsKey(Stock) || Cell(Stock).IsEmpty()
                            ? defaultStock
                            : ReadStock(Cell(Stock)) ?? -1
                    });
                }
                return rows;
            }
        }

        // Columns are found by their header, so their order does not matter.
        private static Dictionary<string, int> ReadHeader(IXLWorksheet sheet)
        {
            var columns = new Dictionary<string, int>();
            foreach (var cell in sheet.Row(1).CellsUsed())
                // Excel for Mac may store "ê" as two characters; Normalize makes them equal.
                if (Aliases.TryGetValue(cell.GetFormattedString().Normalize().Trim(), out var header))
                    columns.TryAdd(header, cell.Address.ColumnNumber);
            if (Required.Any(h => !columns.ContainsKey(h)))
                throw new ShopRuleException(400, "RTXT_SHOP_IMPORT_ERR_HEADER");
            return columns;
        }

        private static decimal? ReadPrice(IXLCell cell)
        {
            if (cell.TryGetValue(out double number) && cell.DataType == XLDataType.Number)
                return Math.Abs(number) < 1e15 ? (decimal)number : null;
            var text = cell.GetFormattedString().Trim();
            if (!PriceText.IsMatch(text)) return null;
            var digits = string.Concat(text.Where(char.IsAsciiDigit));
            return decimal.TryParse(digits, NumberStyles.None, CultureInfo.InvariantCulture, out var price) ? price : null;
        }

        private static int? ReadStock(IXLCell cell) =>
            int.TryParse(cell.GetFormattedString().Trim(), NumberStyles.None, CultureInfo.InvariantCulture, out var stock)
                ? stock
                : null;
    }
}

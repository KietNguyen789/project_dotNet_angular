using authen.shop.data.Models;
using authen.shop.web.Services;
using ClosedXML.Excel;
using Xunit;

namespace authen.tests
{
    public class ShopRulesTests
    {
        private static readonly HashSet<string> NoNames = new();

        private static byte[] Workbook(params object[][] rows)
        {
            using var book = new XLWorkbook();
            var sheet = book.Worksheets.Add("x");
            for (var r = 0; r < rows.Length; r++)
                for (var c = 0; c < rows[r].Length; c++)
                    sheet.Cell(r + 1, c + 1).Value = XLCellValue.FromObject(rows[r][c]);
            using var stream = new MemoryStream();
            book.SaveAs(stream);
            return stream.ToArray();
        }

        [Fact]
        public void Template_can_be_imported_as_it_is()
        {
            var rows = ProductWorkbook.Read(ProductWorkbook.WriteTemplate(), 0);
            ProductRules.Validate(rows, NoNames, "Me");
            var row = Assert.Single(rows);
            Assert.Empty(row.arrErrors);
            Assert.Equal((150000m, 20, "Shop A"), (row.dblPrice, row.intStock, row.strPoster));
        }

        [Fact]
        public void The_five_columns_are_enough_and_may_come_in_any_order()
        {
            var rows = ProductWorkbook.Read(Workbook(
                new object[] { "Giá", "Tên", "Người đăng", "Mô tả", "Ảnh đại diện" },
                new object[] { "1.250.000 đ", "Giày", "", "Da thật", "" },
                new object[] { 99000, "Dép", "Shop B", "", "https://x.vn/a.png" }), defaultStock: 7);
            ProductRules.Validate(rows, NoNames, "Lan");
            Assert.All(rows, r => Assert.Empty(r.arrErrors));
            Assert.Equal((1250000m, "Lan", 7), (rows[0].dblPrice, rows[0].strPoster, rows[0].intStock));
            Assert.Equal((99000m, "Shop B", 7), (rows[1].dblPrice, rows[1].strPoster, rows[1].intStock));
        }

        [Fact]
        public void Bad_file_and_missing_column_are_refused()
        {
            Assert.Equal("RTXT_SHOP_IMPORT_ERR_FILE",
                Assert.Throws<ShopRuleException>(() => ProductWorkbook.Read(new byte[] { 1, 2 }, 0)).Message);
            Assert.Equal("RTXT_SHOP_IMPORT_ERR_HEADER",
                Assert.Throws<ShopRuleException>(() => ProductWorkbook.Read(Workbook(new object[] { "Tên", "Giá" }), 0)).Message);
        }

        [Fact]
        public void Every_wrong_value_reports_its_own_error()
        {
            var header = new object[] { "Tên", "Mô tả", "Giá", "Ảnh đại diện", "Người đăng", "Số lượng" };
            object[] Row(string name, object price, string image = "", object? stock = null) =>
                new[] { name, "", price, image, "S", stock ?? 1 };
            var rows = ProductWorkbook.Read(Workbook(header,
                Row("ok", 1000), Row("OK", 1000), Row("taken", 1000), Row("", 1000), Row("p1", "abc"), Row("p2", -5),
                Row("p3", 10.5), Row("i", 1000, "javascript:alert(1)"), Row("s", 1000, "", "many")), 0);
            ProductRules.Validate(rows, new HashSet<string>(StringComparer.OrdinalIgnoreCase) { "Taken" }, "Me");
            Assert.Equal(new[]
            {
                "", "DUPLICATE", "EXISTS", "NAME", "PRICE", "PRICE", "PRICE", "IMAGE", "STOCK"
            }, rows.Select(r => string.Join(",", r.arrErrors).Replace("RTXT_SHOP_IMPORT_ERR_", "")));
        }

        [Fact]
        public void Order_lines_are_merged_and_sorted_by_product()
        {
            OrderLineRequest Line(long id, int quantity) => new() { intProductId = id, intQuantity = quantity };
            var lines = OrderRules.Normalize(new[] { Line(9, 1), Line(2, 1), Line(9, 2) });
            Assert.Equal(new[] { (2L, 1), (9L, 3) }, lines.Select(l => (l.intProductId, l.intQuantity)));
            Assert.Throws<ShopRuleException>(() => OrderRules.Normalize(null));
            Assert.Throws<ShopRuleException>(() => OrderRules.Normalize(new[] { Line(1, 0) }));
            Assert.Throws<ShopRuleException>(() => OrderRules.Normalize(new[] { Line(1, -3) }));
        }
    }
}

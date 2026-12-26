using authen.system.data.DataAccess;
using authen.system.data.Models;
using authen.system.web.Services;
using ClosedXML.Excel;
using Xunit;

namespace authen.tests
{
    public class UserWorkbookTests
    {
        private static readonly HashSet<string> NoEmails = new(StringComparer.OrdinalIgnoreCase);

        private static UserImportRow Row(string email, string name = "Name", string phone = "", string gender = "") =>
            new() { strEmail = email, strFullName = name, strPhone = phone, strGender = gender };

        [Fact]
        public void Exported_file_can_be_imported_again()
        {
            var file = UserWorkbook.Write(new[]
            {
                new UserDto { email = "a@x.vn", fullName = "Trần Ánh", phone_number = "0901234567", gender = 1, role = "User" },
                new UserDto { email = "b@x.vn", fullName = "B", gender = 0, role = "User" }
            });
            var rows = UserWorkbook.Read(file);
            UserImportRules.Validate(rows, NoEmails);
            Assert.Equal(2, rows.Count);
            Assert.Equal(("a@x.vn", "Trần Ánh", "0901234567", "male"),
                (rows[0].strEmail, rows[0].strFullName, rows[0].strPhone, rows[0].strGender));
            Assert.All(rows, r => Assert.Empty(r.arrErrors));
        }

        [Fact]
        public void Formula_typed_as_a_name_is_exported_as_text()
        {
            var file = UserWorkbook.Write(new[] { new UserDto { email = "a@x.vn", fullName = "=1+1", role = "User" } });
            using var book = new XLWorkbook(new MemoryStream(file));
            var cell = book.Worksheet(1).Cell(2, 2);
            Assert.False(cell.HasFormula);
            Assert.Equal("=1+1", cell.GetString());
        }

        [Fact]
        public void Bad_file_and_wrong_header_give_a_readable_error()
        {
            Assert.Throws<InvalidDataException>(() => UserWorkbook.Read(new byte[] { 1, 2, 3 }));
            using var book = new XLWorkbook();
            book.Worksheets.Add("x").Cell(1, 1).Value = "Something";
            using var stream = new MemoryStream();
            book.SaveAs(stream);
            Assert.Throws<InvalidDataException>(() => UserWorkbook.Read(stream.ToArray()));
        }

        [Fact]
        public void Every_rule_reports_its_own_error()
        {
            var rows = new[]
            {
                Row("ok@x.vn"), Row("OK@x.vn"), Row("taken@x.vn"), Row("not-an-email"),
                Row("n@x.vn", name: " "), Row("p@x.vn", phone: "abc"), Row("g@x.vn", gender: "other")
            };
            UserImportRules.Validate(rows, new HashSet<string>(StringComparer.OrdinalIgnoreCase) { "TAKEN@x.vn" });
            Assert.Empty(rows[0].arrErrors);
            Assert.Equal(new[] { "RTXT_IMPORT_ERR_DUPLICATE" }, rows[1].arrErrors);
            Assert.Equal(new[] { "RTXT_IMPORT_ERR_EXISTS" }, rows[2].arrErrors);
            Assert.Equal(new[] { "RTXT_IMPORT_ERR_EMAIL" }, rows[3].arrErrors);
            Assert.Equal(new[] { "RTXT_IMPORT_ERR_NAME" }, rows[4].arrErrors);
            Assert.Equal(new[] { "RTXT_IMPORT_ERR_PHONE" }, rows[5].arrErrors);
            Assert.Equal(new[] { "RTXT_IMPORT_ERR_GENDER" }, rows[6].arrErrors);
        }

        [Fact]
        public void Sign_ups_are_counted_for_the_last_twelve_months()
        {
            var now = new DateTime(2026, 3, 15);
            var result = sys_report_repo.CountByMonth(new[]
            {
                new DateTime(2026, 3, 1), new DateTime(2026, 3, 31), new DateTime(2025, 4, 1),
                new DateTime(2025, 3, 31) // too old
            }, now);
            Assert.Equal(12, result.Count);
            Assert.Equal(("2025-04", 1), (result[0].name, result[0].count));
            Assert.Equal(("2026-03", 2), (result[11].name, result[11].count));
            Assert.Equal(3, result.Sum(r => r.count));
        }
    }
}

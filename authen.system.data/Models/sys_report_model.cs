using System.Text.RegularExpressions;

namespace authen.system.data.Models
{
    public class NameCount
    {
        public string name { get; set; } = "";
        public int count { get; set; }
    }

    public class AnalyticsDto
    {
        public List<NameCount> signUpsByMonth { get; set; } = new();
        public List<NameCount> documentsByStatus { get; set; } = new();
    }

    public class RolePermissionSaveRequest
    {
        public string? strRole { get; set; }
        public List<string>? arrPermissions { get; set; }
    }

    public class UserImportFileRequest
    {
        public string? strContentBase64 { get; set; }
    }

    public class UserImportCommitRequest
    {
        public List<UserImportRow>? arrRows { get; set; }
    }

    public class UserImportRow
    {
        public int intRowNumber { get; set; }
        public string strEmail { get; set; } = "";
        public string strFullName { get; set; } = "";
        public string strPhone { get; set; } = "";
        public string strGender { get; set; } = "";
        // Resource keys, so the front-end shows them in the user's language.
        public List<string> arrErrors { get; set; } = new();
    }

    // The same rules run at preview and again at commit: rows sent back by the browser are not trusted.
    public static class UserImportRules
    {
        public const int MaxRows = 200;
        private static readonly Regex Email = new(@"^[^\s@]+@[^\s@]+\.[^\s@]+$", RegexOptions.Compiled);
        private static readonly Regex Phone = new(@"^\+?[0-9 .\-]{8,20}$", RegexOptions.Compiled);

        public static void Validate(IReadOnlyList<UserImportRow> rows, IReadOnlySet<string> existingEmails)
        {
            var seen = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
            foreach (var row in rows)
            {
                row.strEmail = (row.strEmail ?? "").Trim();
                row.strFullName = (row.strFullName ?? "").Trim();
                row.strPhone = (row.strPhone ?? "").Trim();
                row.strGender = (row.strGender ?? "").Trim().ToLowerInvariant();
                row.arrErrors = new List<string>();

                if (row.strEmail.Length > 254 || !Email.IsMatch(row.strEmail)) row.arrErrors.Add("RTXT_IMPORT_ERR_EMAIL");
                else if (!seen.Add(row.strEmail)) row.arrErrors.Add("RTXT_IMPORT_ERR_DUPLICATE");
                else if (existingEmails.Contains(row.strEmail)) row.arrErrors.Add("RTXT_IMPORT_ERR_EXISTS");

                if (row.strFullName.Length is 0 or > 200) row.arrErrors.Add("RTXT_IMPORT_ERR_NAME");
                if (row.strPhone.Length > 0 && !Phone.IsMatch(row.strPhone)) row.arrErrors.Add("RTXT_IMPORT_ERR_PHONE");
                if (row.strGender is not ("" or "male" or "female")) row.arrErrors.Add("RTXT_IMPORT_ERR_GENDER");
            }
        }
    }
}

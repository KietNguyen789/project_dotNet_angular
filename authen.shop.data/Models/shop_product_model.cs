namespace authen.shop.data.Models
{
    public class ProductDto
    {
        public long intId { get; set; }
        public string strName { get; set; } = "";
        public string strDescription { get; set; } = "";
        public decimal dblPrice { get; set; }
        public string strImageUrl { get; set; } = "";
        public string strPoster { get; set; } = "";
        public int intStock { get; set; }
        public bool bolIsActive { get; set; }
        public int intVersion { get; set; }
    }

    // One screen of the storefront. intNextId is where the next screen starts; null = the end.
    public class ProductPage
    {
        public List<ProductDto> arrRows { get; set; } = new();
        public long? intNextId { get; set; }
    }

    public class ProductSaveRequest
    {
        // 0 = a new product.
        public long intId { get; set; }
        public string? strName { get; set; }
        public string? strDescription { get; set; }
        public decimal dblPrice { get; set; }
        public string? strImageUrl { get; set; }
        public string? strPoster { get; set; }
        public int intStock { get; set; }
        public bool bolIsActive { get; set; } = true;
        // The version the user was looking at when the form was opened.
        public int intVersion { get; set; }
    }

    public class ProductImportFileRequest
    {
        public string? strContentBase64 { get; set; }
        // Used for rows without a quantity.
        public int intDefaultStock { get; set; }
    }

    public class ProductImportCommitRequest
    {
        public List<ProductImportRow>? arrRows { get; set; }
    }

    public class ProductImportRow
    {
        public int intRowNumber { get; set; }
        public string strName { get; set; } = "";
        public string strDescription { get; set; } = "";
        public decimal dblPrice { get; set; }
        public string strImageUrl { get; set; } = "";
        public string strPoster { get; set; } = "";
        public int intStock { get; set; }
        // Resource keys, so the front-end shows them in the user's language.
        public List<string> arrErrors { get; set; } = new();
    }

    // One set of rules for the form, the import preview and the import itself:
    // rows sent back by the browser are not trusted.
    public static class ProductRules
    {
        public const int MaxRows = 500;
        public const int MaxStock = 1_000_000;
        public const decimal MaxPrice = 100_000_000_000m;

        public static void Validate(
            IReadOnlyList<ProductImportRow> rows, IReadOnlySet<string> existingNames, string defaultPoster)
        {
            var seen = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
            foreach (var row in rows)
            {
                row.strName = (row.strName ?? "").Trim();
                row.strDescription = (row.strDescription ?? "").Trim();
                row.strImageUrl = (row.strImageUrl ?? "").Trim();
                row.strPoster = (row.strPoster ?? "").Trim();
                if (row.strPoster.Length == 0) row.strPoster = defaultPoster;
                row.arrErrors = new List<string>();

                if (row.strName.Length is 0 or > 200) row.arrErrors.Add("RTXT_SHOP_IMPORT_ERR_NAME");
                else if (!seen.Add(row.strName)) row.arrErrors.Add("RTXT_SHOP_IMPORT_ERR_DUPLICATE");
                else if (existingNames.Contains(row.strName)) row.arrErrors.Add("RTXT_SHOP_IMPORT_ERR_EXISTS");

                if (row.strDescription.Length > 4000) row.arrErrors.Add("RTXT_SHOP_IMPORT_ERR_DESC");
                if (row.dblPrice <= 0 || row.dblPrice > MaxPrice || row.dblPrice != decimal.Truncate(row.dblPrice))
                    row.arrErrors.Add("RTXT_SHOP_IMPORT_ERR_PRICE");
                if (!IsImageUrl(row.strImageUrl)) row.arrErrors.Add("RTXT_SHOP_IMPORT_ERR_IMAGE");
                if (row.strPoster.Length is 0 or > 200) row.arrErrors.Add("RTXT_SHOP_IMPORT_ERR_POSTER");
                if (row.intStock is < 0 or > MaxStock) row.arrErrors.Add("RTXT_SHOP_IMPORT_ERR_STOCK");
            }
        }

        // Empty = no picture. Only web addresses: "javascript:" and "data:" never reach the page.
        private static bool IsImageUrl(string value) =>
            value.Length == 0 || (value.Length <= 1000 &&
                Uri.TryCreate(value, UriKind.Absolute, out var uri) &&
                (uri.Scheme == Uri.UriSchemeHttps || uri.Scheme == Uri.UriSchemeHttp));
    }
}

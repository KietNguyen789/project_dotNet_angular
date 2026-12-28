using authen.common.Security;
using authen.shop.data.DataAccess;
using authen.shop.data.Models;
using authen.shop.web.Services;
using authen.system.web.Filters;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace authen.shop.web.Controller
{
    // Storefront (product.view) and product management (product.manage).
    [ApiController]
    [Authorize]
    public partial class shop_productController : ShopBaseController
    {
        private const int MaxImportBytes = 2 * 1024 * 1024;
        private const long ImportBodyLimit = MaxImportBytes * 4L / 3 + 64 * 1024;

        private readonly shop_product_repo _repo;
        public shop_productController(shop_product_repo repo) => _repo = repo;

        // A shopkeeper only reaches their own products, an administrator reaches all of them.
        private string? SellerScope => IsAdmin ? null : CurrentUserId;

        private string DefaultPoster
        {
            get
            {
                var name = User.FindFirst("fullName")?.Value;
                return string.IsNullOrWhiteSpace(name) ? User.FindFirst("email")?.Value ?? "" : name;
            }
        }

        // ── Storefront ─────────────────────────────────────────────────────────

        [HttpGet]
        [HasPermission(Permissions.ProductView)]
        public Task<IActionResult> get_list([FromQuery] string? search, [FromQuery] long? beforeId, CancellationToken token) =>
            RunAsync(async () => await _repo.GetPageAsync(search, beforeId, token));

        [HttpGet]
        [HasPermission(Permissions.ProductView)]
        public Task<IActionResult> get_detail([FromQuery] long id, CancellationToken token) =>
            RunAsync(async () => await _repo.GetActiveAsync(id, token) ?? throw new ShopRuleException(404, ShopErrors.NotFound));

        // ── Management ─────────────────────────────────────────────────────────

        [HttpGet]
        [HasPermission(Permissions.ProductManage)]
        public Task<IActionResult> get_managed_list([FromQuery] string? search, CancellationToken token,
            [FromQuery] int page = 1, [FromQuery] int pageSize = 10) =>
            RunAsync(async () => await _repo.GetForSellerAsync(
                SellerScope, search, Math.Max(1, page), Math.Clamp(pageSize, 1, 100), token));

        [HttpPost]
        [HasPermission(Permissions.ProductManage)]
        [Audit("product.save")]
        public Task<IActionResult> save_product([FromBody] ProductSaveRequest request, CancellationToken token) =>
            RunAsync(async () =>
            {
                var row = new ProductImportRow
                {
                    strName = request.strName ?? "",
                    strDescription = request.strDescription ?? "",
                    dblPrice = request.dblPrice,
                    strImageUrl = request.strImageUrl ?? "",
                    strPoster = request.strPoster ?? "",
                    intStock = request.intStock
                };
                ProductRules.Validate(new[] { row }, new HashSet<string>(), DefaultPoster);
                if (row.arrErrors.Count > 0) throw new ShopRuleException(400, row.arrErrors[0]);

                if (request.intId == 0)
                {
                    if (await _repo.InsertManyAsync(CurrentUserId, new[] { row }, token) == 0)
                        throw new ShopRuleException(409, ShopErrors.NameTaken);
                }
                else
                {
                    request.strName = row.strName;
                    request.strDescription = row.strDescription;
                    request.strImageUrl = row.strImageUrl;
                    request.strPoster = row.strPoster;
                    await _repo.UpdateAsync(SellerScope, request, token);
                }
                return new { message = "Saved." };
            });

        // ── Import: nothing is written until the user confirms the preview ─────

        [HttpGet]
        [HasPermission(Permissions.ProductManage)]
        public IActionResult get_import_template() => Ok(new
        {
            strFileName = "products.xlsx",
            strMimeType = ProductWorkbook.MimeType,
            strContentBase64 = Convert.ToBase64String(ProductWorkbook.WriteTemplate())
        });

        [HttpPost]
        [HasPermission(Permissions.ProductManage)]
        [RequestSizeLimit(ImportBodyLimit)]
        public Task<IActionResult> preview_import([FromBody] ProductImportFileRequest request, CancellationToken token) =>
            RunAsync(async () =>
            {
                var buffer = new byte[MaxImportBytes];
                if (string.IsNullOrEmpty(request.strContentBase64) ||
                    !Convert.TryFromBase64String(request.strContentBase64, buffer, out var length))
                    throw new ShopRuleException(400, "RTXT_SHOP_IMPORT_ERR_FILE");
                var rows = ProductWorkbook.Read(buffer[..length], request.intDefaultStock);
                await ValidateRows(rows, token);
                return rows;
            });

        [HttpPost]
        [HasPermission(Permissions.ProductManage)]
        [Audit("product.import")]
        [RequestSizeLimit(ImportBodyLimit)]
        public Task<IActionResult> commit_import([FromBody] ProductImportCommitRequest request, CancellationToken token) =>
            RunAsync(async () =>
            {
                var rows = request.arrRows ?? new List<ProductImportRow>();
                if (rows.Count is 0 or > ProductRules.MaxRows) throw new ShopRuleException(400, ShopErrors.Input);
                await ValidateRows(rows, token);
                if (rows.Any(r => r.arrErrors.Count > 0)) throw new ShopRuleException(409, ShopErrors.Changed);
                return new { intCreated = await _repo.InsertManyAsync(CurrentUserId, rows, token) };
            });

        private async Task ValidateRows(List<ProductImportRow> rows, CancellationToken token)
        {
            var names = rows.Select(r => (r.strName ?? "").Trim()).Where(n => n.Length > 0);
            ProductRules.Validate(rows, await _repo.GetExistingNamesAsync(CurrentUserId, names, token), DefaultPoster);
        }
    }
}

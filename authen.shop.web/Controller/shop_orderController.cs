using authen.common.Security;
using authen.shop.data.DataAccess;
using authen.shop.data.Models;
using authen.shop.web.Services;
using authen.system.web.Filters;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace authen.shop.web.Controller
{
    // Orders and payment. Every query is limited to the caller's own orders.
    [ApiController]
    [Authorize]
    [HasPermission(Permissions.OrderCreate)]
    public partial class shop_orderController : ShopBaseController
    {
        private readonly shop_order_repo _repo;
        private readonly PaymentService _payments;

        public shop_orderController(shop_order_repo repo, PaymentService payments)
        {
            _repo = repo;
            _payments = payments;
        }

        [HttpPost]
        public Task<IActionResult> create_order([FromBody] OrderCreateRequest request, CancellationToken token) =>
            RunAsync(async () =>
            {
                if (request.strRequestKey == Guid.Empty) throw new ShopRuleException(400, ShopErrors.Input);
                var lines = OrderRules.Normalize(request.arrLines);
                return new { intId = await _repo.CreateAsync(CurrentUserId, request.strRequestKey, lines, token) };
            });

        [HttpGet]
        public Task<IActionResult> get_my_orders(CancellationToken token) =>
            RunAsync(async () => await _repo.GetLatestAsync(CurrentUserId, token));

        [HttpGet]
        public Task<IActionResult> get_order([FromQuery] long id, CancellationToken token) =>
            RunAsync(async () => await _repo.GetAsync(CurrentUserId, id, token));

        [HttpPost]
        [Audit("order.pay")]
        public Task<IActionResult> pay_order([FromQuery] long id, [FromBody] OrderPayRequest request, CancellationToken token) =>
            RunAsync(async () =>
            {
                await _payments.PayAsync(CurrentUserId, id, request, token);
                return await _repo.GetAsync(CurrentUserId, id, CancellationToken.None);
            });
    }
}

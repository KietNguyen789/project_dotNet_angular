using authen.shop.data.DataAccess;
using authen.shop.data.Models;
using Microsoft.Extensions.Logging;

namespace authen.shop.web.Services
{
    // Facade over the payment steps: claim the order, call the provider, record the result.
    public sealed class PaymentService
    {
        // Must stay well below OrderWorker.StuckAfter: a payment that is still running is not stuck.
        public static readonly TimeSpan ProviderTimeout = TimeSpan.FromSeconds(30);

        private readonly shop_order_repo _orders;
        private readonly IReadOnlyDictionary<string, IPaymentMethod> _methods;
        private readonly ILogger<PaymentService> _logger;

        public PaymentService(shop_order_repo orders, IEnumerable<IPaymentMethod> methods, ILogger<PaymentService> logger)
        {
            _orders = orders;
            _methods = methods.ToDictionary(m => m.Code);
            _logger = logger;
        }

        public async Task PayAsync(string customerId, long orderId, OrderPayRequest request, CancellationToken token)
        {
            if (!_methods.TryGetValue(request.strMethod ?? "", out var method))
                throw new ShopRuleException(400, ShopErrors.Input);

            var claim = await _orders.ClaimPaymentAsync(customerId, orderId, method.Code, token);
            if (claim == null) return;

            // From here on the caller's token is ignored: when the customer closes the page,
            // the result of the payment must still be saved.
            var result = await ChargeAsync(method, claim, request.bolSimulateFailure);
            if (!await _orders.RecordPaymentAsync(
                    claim, result.Succeeded, result.Reference, method.FinalStatus, CancellationToken.None))
            {
                _logger.LogError("Payment {PaymentId} of order {OrderId} was closed before its result arrived (succeeded: {Succeeded})",
                    claim.PaymentId, claim.OrderId, result.Succeeded);
                throw new ShopRuleException(409, ShopErrors.Busy);
            }
            if (!result.Succeeded) throw new ShopRuleException(402, ShopErrors.Declined);
        }

        private async Task<PaymentResult> ChargeAsync(IPaymentMethod method, PaymentClaim claim, bool simulateFailure)
        {
            using var timeout = new CancellationTokenSource(ProviderTimeout);
            try
            {
                return await method.ChargeAsync(claim.OrderId, claim.Amount, simulateFailure, timeout.Token);
            }
            catch (Exception ex)
            {
                // Correct for the simulation only. After a timeout a real provider may still have taken
                // the money, so its result has to be asked for instead of assumed.
                _logger.LogError(ex, "Payment provider {Method} failed for order {OrderId}", method.Code, claim.OrderId);
                return new PaymentResult(false, "");
            }
        }
    }
}

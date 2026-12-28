using authen.shop.data.Models;

namespace authen.shop.web.Services
{
    public sealed record PaymentResult(bool Succeeded, string Reference);

    // One way to pay (Strategy pattern). A real provider is a new class registered in
    // ShopExtension; the order flow does not change.
    public interface IPaymentMethod
    {
        string Code { get; }
        // Status of the order after a successful call.
        string FinalStatus { get; }
        Task<PaymentResult> ChargeAsync(long orderId, decimal amount, bool simulateFailure, CancellationToken token);
    }

    public sealed class CashOnDelivery : IPaymentMethod
    {
        public string Code => "cod";
        public string FinalStatus => OrderStatus.Confirmed;

        // Nothing to charge now: the customer pays the courier.
        public Task<PaymentResult> ChargeAsync(long orderId, decimal amount, bool simulateFailure, CancellationToken token) =>
            Task.FromResult(new PaymentResult(true, ""));
    }

    // Stands in for a bank or a card provider: it waits like a remote call, and no money moves.
    public sealed class SimulatedProvider : IPaymentMethod
    {
        public SimulatedProvider(string code) => Code = code;
        public string Code { get; }
        public string FinalStatus => OrderStatus.Paid;

        public async Task<PaymentResult> ChargeAsync(long orderId, decimal amount, bool simulateFailure, CancellationToken token)
        {
            await Task.Delay(500, token);
            return new PaymentResult(!simulateFailure, $"SIM-{Guid.NewGuid():N}");
        }
    }
}

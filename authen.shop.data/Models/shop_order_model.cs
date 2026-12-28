namespace authen.shop.data.Models
{
    public static class OrderStatus
    {
        public const string Pending = "pending";      // stock reserved, waiting for payment
        public const string Paying = "paying";        // the payment provider is working
        public const string Paid = "paid";
        public const string Confirmed = "confirmed";  // cash on delivery: accepted, paid later
        public const string Expired = "expired";      // not paid in time, stock returned
    }

    public class OrderDto
    {
        public long intId { get; set; }
        public string strStatus { get; set; } = "";
        public decimal dblTotal { get; set; }
        public string strPaymentMethod { get; set; } = "";
        public DateTime strCreatedAt { get; set; }
        public DateTime strExpiresAt { get; set; }
        public List<OrderLineDto> arrLines { get; set; } = new();
    }

    public class OrderLineDto
    {
        public long intOrderId { get; set; }
        public long intProductId { get; set; }
        public string strName { get; set; } = "";
        public string strImageUrl { get; set; } = "";
        public decimal dblPrice { get; set; }
        public int intQuantity { get; set; }
    }

    public class OrderCreateRequest
    {
        public Guid strRequestKey { get; set; }
        public List<OrderLineRequest>? arrLines { get; set; }
    }

    public class OrderLineRequest
    {
        public long intProductId { get; set; }
        public int intQuantity { get; set; }
    }

    public class OrderPayRequest
    {
        public string? strMethod { get; set; }
        // Only the simulated providers read this.
        public bool bolSimulateFailure { get; set; }
    }

    public static class OrderRules
    {
        public const int MaxLines = 20;
        public const int MaxQuantity = 100;
        public static readonly TimeSpan ReserveFor = TimeSpan.FromMinutes(15);

        // Same product twice becomes one line. Sorted by id: every order locks products in the
        // same sequence, so two orders can wait for each other but never in a circle (no deadlock).
        public static List<OrderLineRequest> Normalize(IEnumerable<OrderLineRequest>? lines)
        {
            var all = lines?.ToList() ?? new List<OrderLineRequest>();
            if (all.Count is 0 or > MaxLines || all.Any(l => l.intQuantity is < 1 or > MaxQuantity))
                throw new ShopRuleException(400, ShopErrors.Input);
            return all.GroupBy(l => l.intProductId)
                .Select(g => new OrderLineRequest { intProductId = g.Key, intQuantity = g.Sum(l => l.intQuantity) })
                .OrderBy(l => l.intProductId)
                .ToList();
        }
    }
}

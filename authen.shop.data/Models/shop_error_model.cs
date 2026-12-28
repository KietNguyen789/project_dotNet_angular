namespace authen.shop.data.Models
{
    // A business rule refused the request. The key is a front-end resource key, so the
    // customer reads the reason in their own language.
    public sealed class ShopRuleException : Exception
    {
        public int StatusCode { get; }
        public ShopRuleException(int statusCode, string key) : base(key) => StatusCode = statusCode;
    }

    public static class ShopErrors
    {
        public const string NotFound = "RTXT_SHOP_ERR_NOT_FOUND";
        public const string Input = "RTXT_SHOP_ERR_INPUT";
        public const string Stock = "RTXT_SHOP_ERR_STOCK";
        public const string Changed = "RTXT_SHOP_ERR_CHANGED";
        public const string NameTaken = "RTXT_SHOP_ERR_NAME_TAKEN";
        public const string Expired = "RTXT_SHOP_ERR_EXPIRED";
        public const string Paying = "RTXT_SHOP_ERR_PAYING";
        public const string Declined = "RTXT_SHOP_ERR_DECLINED";
        public const string Busy = "RTXT_SHOP_ERR_BUSY";
        public const string Database = "RTXT_SHOP_ERR_DATABASE";
    }
}

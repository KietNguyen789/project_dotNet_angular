using authen.common.data.Models;

namespace authen.shop.web.Controller
{
    partial class shop_orderController
    {
        // Every action needs a login and a permission, so nothing is public.
        public static ControllerAppModel declare = new ControllerAppModel()
        {
            id = "shop_order",
            title = "shop_order",
            url = "/orders",
            icon = "fa fa-shopping-bag",
            icon_image = "",
            translate = "shop_order",
            type = "item",
            controller = "shop_order",
            module = "shop",
            type_user = 1,
        };
    }
}

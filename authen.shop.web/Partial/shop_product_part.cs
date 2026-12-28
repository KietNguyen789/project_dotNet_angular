using authen.common.data.Models;

namespace authen.shop.web.Controller
{
    partial class shop_productController
    {
        // Every action needs a login and a permission, so nothing is public.
        public static ControllerAppModel declare = new ControllerAppModel()
        {
            id = "shop_product",
            title = "shop_product",
            url = "/shop",
            icon = "fa fa-shopping-bag",
            icon_image = "",
            translate = "shop_product",
            type = "item",
            controller = "shop_product",
            module = "shop",
            type_user = 1,
        };
    }
}

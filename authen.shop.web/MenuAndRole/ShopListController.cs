using authen.common.data.Models;
using authen.shop.web.Controller;

namespace authen.shop.web.MenuAndRole
{
    public static class ShopListController
    {
        public static List<ControllerAppModel> list_controller = new List<ControllerAppModel>()
        {
            shop_productController.declare,
            shop_orderController.declare
        };
    }
}

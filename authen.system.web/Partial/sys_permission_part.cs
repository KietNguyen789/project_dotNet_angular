using authen.common.data.Models;

namespace authen.system.web.Controller
{
    partial class sys_permissionController
    {
        // Every action needs a login and a permission, so nothing is public.
        public static ControllerAppModel declare = new ControllerAppModel()
        {
            id = "sys_permission",
            title = "sys_permission",
            url = "/permission",
            icon = "fa fa-lock",
            icon_image = "",
            translate = "sys_permission",
            type = "item",
            controller = "sys_permission",
            module = "system",
            type_user = 1,
        };
    }
}

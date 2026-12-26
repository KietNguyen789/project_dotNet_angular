using authen.common.data.Models;

namespace authen.system.web.Controller
{
    partial class sys_auditController
    {
        // Every action needs a login and a permission, so nothing is public.
        public static ControllerAppModel declare = new ControllerAppModel()
        {
            id = "sys_audit",
            title = "sys_audit",
            url = "/audit",
            icon = "fa fa-list",
            icon_image = "",
            translate = "sys_audit",
            type = "item",
            controller = "sys_audit",
            module = "system",
            type_user = 1,
        };
    }
}

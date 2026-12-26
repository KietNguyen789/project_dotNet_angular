using authen.common.data.Models;

namespace authen.system.web.Controller
{
    partial class sys_reportController
    {
        // Every action needs a login and a permission, so nothing is public.
        public static ControllerAppModel declare = new ControllerAppModel()
        {
            id = "sys_report",
            title = "sys_report",
            url = "/dashboard",
            icon = "fa fa-chart-line",
            icon_image = "",
            translate = "sys_report",
            type = "item",
            controller = "sys_report",
            module = "system",
            type_user = 1,
        };
    }
}

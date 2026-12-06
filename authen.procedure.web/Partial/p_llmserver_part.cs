using authen.common.data.Models;

namespace authen.procedure.web.Controller
{
    partial class p_llmserverController
    {
        public static ControllerAppModel declare = new ControllerAppModel()
        {
            id = "p_llmserver",
            title = "p_llmserver",
            url = "/procedure",
            icon = "fa fa-file",
            icon_image = "",
            translate = "p_llmserver",
            type = "item",
            controller = "p_llmserver",
            module = "system",
            is_badge = false,
            is_approval = false,
            is_show_all_user = false,
            is_show_domain_not_init = false,
            type_user = 1,
            // Every action requires login, so nothing is public.
            list_controller_action_public = new List<string>(),
            list_controller_action_publicNonLogin = new List<string>(),
        };
    }
}

using authen.common.data.Models;
using authen.procedure.web.Controller;

namespace authen.procedure.web.MenuAndRole
{
    public static class ProcedureListController
    {
        public static List<ControllerAppModel> list_controller = new List<ControllerAppModel>()
        {
            p_procedureController.declare,
            p_llmserverController.declare,
            p_documentqaController.declare
        };
    }
}

// Models/Procedure/Aecm_ProcedureSign.ts
// Sign page: download and sign documents that are saved in the user's storage.
import type { ProcedurePageConfig } from "./Aecm_Procedure";

export const objProcedureSignPage: ProcedurePageConfig = {
  strPageKey: "sign",
  strTitleKey: "RTXT_PROCEDURE_TAB_SIGN",
  strDescriptionKey: "RTXT_PROCEDURE_SIGN_DESC",
  arrVisibleStatuses: ["saved", "signed"],
  arrActions: ["download", "sign"],
};

export interface ProcedureSignDocValues {
  strDocId: string;
  strSignedBy: string;
  // PNG (base64) from the signature pad; "" until the signature library is installed.
  strSignatureBase64: string;
}

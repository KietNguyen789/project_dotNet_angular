// Models/Procedure/Aecm_ProcedurePublic.ts
// Public page: download and publish documents that are signed.
import type { ProcedurePageConfig } from "./Aecm_Procedure";

export const objProcedurePublicPage: ProcedurePageConfig = {
  strPageKey: "public",
  strTitleKey: "RTXT_PROCEDURE_TAB_PUBLIC",
  strDescriptionKey: "RTXT_PROCEDURE_PUBLIC_DESC",
  arrVisibleStatuses: ["signed", "published"],
  arrActions: ["download", "public"],
};

export interface ProcedurePublicDocValues {
  strDocId: string;
}

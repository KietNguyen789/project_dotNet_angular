// Models/Procedure/Aecm_ProcedureInit.ts
// Init page: create documents, edit them (all types but PDF), download, save to storage.
import {
  hshProcedureDocTypes,
  INT_DOC_NAME_MAX_LENGTH,
  validateDocFile,
} from "./Aecm_Procedure";
import type {
  ProcedureDocType,
  ProcedurePageConfig,
  ProcedureValidationError,
} from "./Aecm_Procedure";

export const objProcedureInitPage: ProcedurePageConfig = {
  strPageKey: "init",
  strTitleKey: "RTXT_PROCEDURE_TAB_INIT",
  strDescriptionKey: "RTXT_PROCEDURE_INIT_DESC",
  arrVisibleStatuses: ["draft", "saved"],
  arrActions: ["edit", "download", "save"],
};

export interface ProcedureCreateDocValues {
  strDocName: string;
  strDocType: ProcedureDocType;
  objFile: File | null;
}

export type ProcedureCreateDocErrors = Partial<
  Record<keyof ProcedureCreateDocValues, ProcedureValidationError>
>;

export function buildEmptyCreateDocValues(): ProcedureCreateDocValues {
  return { strDocName: "", strDocType: "word", objFile: null };
}

export function validateCreateDoc(objValues: ProcedureCreateDocValues): ProcedureCreateDocErrors {
  const objErrors: ProcedureCreateDocErrors = {};
  const strName = objValues.strDocName.trim();

  if (strName.length === 0) {
    objErrors.strDocName = { strLabelKey: "RTXT_ERR_NAME_REQUIRED", arrArgs: [] };
  } else if (strName.length > INT_DOC_NAME_MAX_LENGTH) {
    objErrors.strDocName = {
      strLabelKey: "RTXT_ERR_NAME_TOO_LONG",
      arrArgs: [INT_DOC_NAME_MAX_LENGTH],
    };
  }

  if (objValues.objFile) {
    const objFileError = validateDocFile(
      objValues.strDocType,
      objValues.objFile.name,
      objValues.objFile.size,
    );
    if (objFileError) objErrors.objFile = objFileError;
  } else if (hshProcedureDocTypes[objValues.strDocType].bolRequiresFile) {
    objErrors.objFile = { strLabelKey: "RTXT_ERR_FILE_REQUIRED_PDF", arrArgs: [] };
  }

  return objErrors;
}

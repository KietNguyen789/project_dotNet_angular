// Models/Procedure/Aecm_ProcedureInit.ts
// Init page: create documents, edit them (all types but PDF), download, save to storage.
import { INT_DOC_NAME_MAX_LENGTH, validateDocFile } from "./Aecm_Procedure";
import type {
  ProcedurePageConfig,
  ProcedureValidationError,
} from "./Aecm_Procedure";

export const objProcedureInitPersonalPage: ProcedurePageConfig = {
  strPageKey: "personalinit",
  strTitleKey: "RTXT_PROCEDURE_TAB_PERSONALINIT",
  strDescriptionKey: "RTXT_PROCEDURE_TAB_PERSONALINIT",
  arrVisibleStatuses: ["draft", "saved"],
  arrActions: ["edit", "download", "save"],
};

export interface ProcedureCreatePersonalValues {
  Name: string | null | undefined;
  Skill: string | null | undefined;
  Note: string | null | undefined;
  Apperance: File | null;
}

export type ProcedureCreatePersonalErrors = Partial<
  Record<keyof ProcedureCreatePersonalValues, ProcedureValidationError>
>;

export function buildEmptyCreatePersonalValues(): ProcedureCreatePersonalValues {
  return { Name: "", Note: "", Skill: "", Apperance: null };
}

export function validateCreatePersonal(
  objValues: ProcedureCreatePersonalValues,
): ProcedureCreatePersonalErrors {
  const objErrors: ProcedureCreatePersonalErrors = {};
  const strName = (objValues.Name ?? "").trim();

  if (strName.length === 0) {
    objErrors.Name = {
      strLabelKey: "RTXT_ERR_NAME_REQUIRED",
      arrArgs: [],
    };
  } else if (strName.length > INT_DOC_NAME_MAX_LENGTH) {
    objErrors.Name = {
      strLabelKey: "RTXT_ERR_NAME_TOO_LONG",
      arrArgs: [INT_DOC_NAME_MAX_LENGTH],
    };
  }

  if (objValues.Apperance) {
    const objFileError = validateDocFile(
      "image",
      objValues.Apperance.name,
      objValues.Apperance.size,
    );
    if (objFileError) objErrors.Apperance = objFileError;
  }

  return objErrors;
}

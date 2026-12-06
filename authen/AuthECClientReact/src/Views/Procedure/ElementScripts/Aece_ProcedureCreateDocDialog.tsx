import { useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { AecButton } from "~/Gadgets/Common/Components/Button";
import { AecDialog } from "~/Gadgets/Common/Components/Dialog";
import { AecInput } from "~/Gadgets/Common/Components/Input";
import {
  SalCreateBlankImageBase64,
  SalReadFileAsBase64,
} from "~/Gadgets/Aecg_File";
import { SalFormatLabel } from "~/Gadgets/Aecg_Localization";
import type { LabelTable } from "~/Gadgets/Aecg_Localization";
import {
  arrProcedureDocTypes,
  buildNewProcedureDoc,
  hshProcedureDocTypes,
  SalBuildAcceptAttribute,
  SalDetectDocType,
  SalGetDefaultExtension,
  SalGetFileExtension,
  SalGetMimeType,
} from "~/Models/Procedure/Aecm_Procedure";
import type {
  ProcedureDocContent,
  ProcedureDocDto,
  ProcedureDocType,
  ProcedureValidationError,
} from "~/Models/Procedure/Aecm_Procedure";
import {
  buildEmptyCreateDocValues,
  validateCreateDoc,
} from "~/Models/Procedure/Aecm_ProcedureInit";
import type {
  ProcedureCreateDocErrors,
  ProcedureCreateDocValues,
} from "~/Models/Procedure/Aecm_ProcedureInit";
import { useAppDispatch, useAppSelector } from "~/Gadgets/Aecg_Store";
import {
  SaveProcedureDocThunk,
  GetProcedureDocListThunk,
} from "~/Store/Procedure/Aecc_ProcedureThunk";
type ProcedureCreateDocDialogProps = {
  bolOpen: boolean;
  strOwnerId: string;
  hshLocalLabels: LabelTable;
  onClose: () => void;
  fncOnCreate: (objDoc: ProcedureDocDto) => void;
};

// Content of a new document: the uploaded file, or a blank one of the chosen type.
async function buildInitialContent(
  objValues: ProcedureCreateDocValues,
): Promise<ProcedureDocContent> {
  if (objValues.objFile) {
    const strExtension = SalGetFileExtension(objValues.objFile.name);
    return {
      strContentBase64: await SalReadFileAsBase64(objValues.objFile),
      strMimeType: SalGetMimeType(objValues.strDocType, strExtension),
      strFileExtension: strExtension,
    };
  }
  const strExtension = SalGetDefaultExtension(objValues.strDocType);
  return {
    // Word/Excel stay blank until their editor library fills them in.
    strContentBase64:
      objValues.strDocType === "image" ? SalCreateBlankImageBase64() : "",
    strMimeType: SalGetMimeType(objValues.strDocType, strExtension),
    strFileExtension: strExtension,
  };
}

export function Aece_ProcedureCreateDocDialog({
  bolOpen,
  strOwnerId,
  hshLocalLabels,
  onClose,
  fncOnCreate,
}: ProcedureCreateDocDialogProps) {
  const [objValues, setObjValues] = useState<ProcedureCreateDocValues>(
    buildEmptyCreateDocValues,
  );
  const [objErrors, setObjErrors] = useState<ProcedureCreateDocErrors>({});
  const [bolSubmitting, setBolSubmitting] = useState(false);
  const [intFileInputKey, setIntFileInputKey] = useState(0);
  const fncDispatch = useAppDispatch();

  function formatError(
    objError?: ProcedureValidationError,
  ): string | undefined {
    return objError
      ? SalFormatLabel(
          hshLocalLabels[objError.strLabelKey] ?? objError.strLabelKey,
          ...objError.arrArgs,
        )
      : undefined;
  }

  function resetForm() {
    setObjValues(buildEmptyCreateDocValues());
    setObjErrors({});
    setIntFileInputKey((intKey) => intKey + 1);
  }

  function handleClose() {
    resetForm();
    onClose();
  }

  function handleChangeType(objEvent: ChangeEvent<HTMLSelectElement>) {
    const strDocType = objEvent.target.value as ProcedureDocType;
    setObjValues((objPrevious) => ({ ...objPrevious, strDocType }));
    setObjErrors((objPrevious) => ({ ...objPrevious, objFile: undefined }));
  }

  function handleChangeFile(objEvent: ChangeEvent<HTMLInputElement>) {
    const objFile = objEvent.target.files?.[0] ?? null;
    setObjValues((objPrevious) => ({
      ...objPrevious,
      objFile,
      // The file decides the type, and fills the name when it is still empty.
      strDocType:
        (objFile && SalDetectDocType(objFile.name)) || objPrevious.strDocType,
      strDocName:
        objPrevious.strDocName.trim() || !objFile
          ? objPrevious.strDocName
          : objFile.name.replace(/\.[^.]+$/, ""),
    }));
    setObjErrors((objPrevious) => ({
      ...objPrevious,
      objFile: undefined,
      strDocName: undefined,
    }));
  }

  async function handleSubmit(objEvent: FormEvent<HTMLFormElement>) {
    objEvent.preventDefault();
    const objValidation = validateCreateDoc(objValues);
    setObjErrors(objValidation);
    if (Object.keys(objValidation).length > 0) return;

    setBolSubmitting(true);
    try {
      const objContent = await buildInitialContent(objValues);
      const doc = buildNewProcedureDoc(
        objValues.strDocName,
        objValues.strDocType,
        objContent,
        strOwnerId,
      );

      const objResult = fncDispatch(SaveProcedureDocThunk(doc));
      objResult
        .unwrap()
        .then((res) => {})
        .catch((ex) => {
          throw ex;
        })
        .finally(() => {
          fncOnCreate(doc);
          resetForm();
        });
    } catch (ex) {
      console.error("Aece_ProcedureCreateDocDialog.tsx", ex);
      setObjErrors({
        objFile: { strLabelKey: "RTXT_ERR_FILE_READ", arrArgs: [] },
      });
    } finally {
      setBolSubmitting(false);
    }
  }

  return (
    <AecDialog
      bolOpen={bolOpen}
      strTitle={hshLocalLabels.RTXT_CREATE_TITLE}
      onClose={handleClose}
      objFooter={
        <>
          <AecButton
            strVariant="secondary"
            onClick={handleClose}
            disabled={bolSubmitting}
          >
            {hshLocalLabels.RTXT_BTN_CANCEL}
          </AecButton>
          <AecButton
            type="submit"
            form="procedure-create-doc-form"
            bolLoading={bolSubmitting}
          >
            {hshLocalLabels.RTXT_BTN_CREATE}
          </AecButton>
        </>
      }
    >
      <form
        id="procedure-create-doc-form"
        className="procedure-form"
        onSubmit={handleSubmit}
        noValidate
      >
        <AecInput
          strLabel={hshLocalLabels.RTXT_FIELD_DOC_NAME}
          value={objValues.strDocName}
          strError={formatError(objErrors.strDocName)}
          onChange={(objEvent) => {
            const strDocName = objEvent.target.value;
            setObjValues((objPrevious) => ({ ...objPrevious, strDocName }));
            setObjErrors((objPrevious) => ({
              ...objPrevious,
              strDocName: undefined,
            }));
          }}
          bolBlock
          autoFocus
        />

        <label className="procedure-form__field">
          <span className="procedure-form__label">
            {hshLocalLabels.RTXT_FIELD_DOC_TYPE}
          </span>
          <select
            className="procedure-form__select"
            value={objValues.strDocType}
            onChange={handleChangeType}
          >
            {arrProcedureDocTypes.map((strDocType) => (
              <option key={strDocType} value={strDocType}>
                {hshLocalLabels[hshProcedureDocTypes[strDocType].strLabelKey]}
              </option>
            ))}
          </select>
        </label>

        <label className="procedure-form__field">
          <span className="procedure-form__label">
            {hshLocalLabels.RTXT_FIELD_FILE}
          </span>
          <input
            key={intFileInputKey}
            type="file"
            className="procedure-form__file"
            accept={arrProcedureDocTypes.map(SalBuildAcceptAttribute).join(",")}
            onChange={handleChangeFile}
          />
          <span className="procedure-form__hint">
            {hshLocalLabels.RTXT_FIELD_FILE_HINT}
          </span>
          {objErrors.objFile ? (
            <span className="procedure-form__error" role="alert">
              {formatError(objErrors.objFile)}
            </span>
          ) : null}
        </label>
      </form>
    </AecDialog>
  );
}

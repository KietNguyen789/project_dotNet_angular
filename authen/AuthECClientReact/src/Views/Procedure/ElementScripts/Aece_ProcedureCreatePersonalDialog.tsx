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
  buildNewProcedureDoc,
  SalBuildAcceptAttribute,
  SalGetDefaultExtension,
  SalGetFileExtension,
  SalGetMimeType,
} from "~/Models/Procedure/Aecm_Procedure";
import type {
  ProcedureDocContent,
  ProcedureDocDto,
  ProcedureValidationError,
} from "~/Models/Procedure/Aecm_Procedure";
import {
  buildEmptyCreatePersonalValues,
  validateCreatePersonal,
} from "~/Models/Procedure/Aecm_ProcedurePersonal";
import type {
  ProcedureCreatePersonalErrors,
  ProcedureCreatePersonalValues,
} from "~/Models/Procedure/Aecm_ProcedurePersonal";
import { useAppDispatch } from "~/Gadgets/Aecg_Store";
import { SaveProcedureDocThunk } from "~/Store/Procedure/Aecc_ProcedureThunk";

type ProcedureCreatePersonalDialogProps = {
  bolOpen: boolean;
  strOwnerId: string;
  hshLocalLabels: LabelTable;
  onClose: () => void;
  fncOnCreate: (objDoc: ProcedureDocDto) => void;
};

// Content of a new document: the uploaded file, or a blank one of the chosen type.
async function buildInitialContent(
  objValues: ProcedureCreatePersonalValues,
): Promise<ProcedureDocContent> {
  const objFile = objValues.Apperance;
  const strExtension = objFile
    ? SalGetFileExtension(objFile.name)
    : SalGetDefaultExtension("image");
  return {
    strContentBase64: objFile
      ? await SalReadFileAsBase64(objFile)
      : SalCreateBlankImageBase64(),
    strMimeType: SalGetMimeType("image", strExtension),
    strFileExtension: strExtension,
  };
}

export function Aece_ProcedureCreatePersonalDialog({
  bolOpen,
  strOwnerId,
  hshLocalLabels,
  onClose,
  fncOnCreate,
}: ProcedureCreatePersonalDialogProps) {
  const [objValues, setObjValues] = useState<ProcedureCreatePersonalValues>(
    buildEmptyCreatePersonalValues,
  );
  const [objErrors, setObjErrors] = useState<ProcedureCreatePersonalErrors>({});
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
    setObjValues(buildEmptyCreatePersonalValues());
    setObjErrors({});
    setIntFileInputKey((intKey) => intKey + 1);
  }

  function handleClose() {
    resetForm();
    onClose();
  }

  function handleChangeFile(objEvent: ChangeEvent<HTMLInputElement>) {
    const objFile = objEvent.target.files?.[0] ?? null;
    setObjValues((objPrevious) => ({
      ...objPrevious,
      Apperance: objFile,
      Name:
        (objPrevious.Name ?? "").trim() || !objFile
          ? objPrevious.Name
          : objFile.name.replace(/\.[^.]+$/, ""),
    }));
    setObjErrors((objPrevious) => ({
      ...objPrevious,
      Apperance: undefined,
      Name: undefined,
    }));
  }

  async function handleSubmit(objEvent: FormEvent<HTMLFormElement>) {
    objEvent.preventDefault();
    const objValidation = validateCreatePersonal(objValues);
    setObjErrors(objValidation);
    if (Object.keys(objValidation).length > 0) return;

    setBolSubmitting(true);
    try {
      const objContent = await buildInitialContent(objValues);
      const objDoc = buildNewProcedureDoc(
        objValues.Name ?? "",
        "image",
        objContent,
        strOwnerId,
      );

      const objResult = fncDispatch(SaveProcedureDocThunk(objDoc));
      objResult
        .unwrap()
        .then(() => {})
        .catch((ex) => {
          throw ex;
        })
        .finally(() => {
          fncOnCreate(objDoc);
          resetForm();
        });
    } catch (ex) {
      console.error("Aece_ProcedureCreatePersonalDialog.tsx", ex);
      setObjErrors({
        Apperance: { strLabelKey: "RTXT_ERR_FILE_READ", arrArgs: [] },
      });
    } finally {
      setBolSubmitting(false);
    }
  }
  const handleEditorChange = (str: string) => {
    console.log(str);
  };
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
            form="procedure-create-personal-form"
            bolLoading={bolSubmitting}
          >
            {hshLocalLabels.RTXT_BTN_CREATE}
          </AecButton>
        </>
      }
    >
      <form
        id="procedure-create-personal-form"
        className="procedure-form"
        onSubmit={handleSubmit}
        noValidate
      >
        <AecInput
          strLabel={hshLocalLabels.RTXT_FIELD_PERSONAL_NAME}
          value={objValues.Name ?? ""}
          strError={formatError(objErrors.Name)}
          onChange={(objEvent) => {
            const strName = objEvent.target.value;
            setObjValues((objPrevious) => ({ ...objPrevious, Name: strName }));
            setObjErrors((objPrevious) => ({
              ...objPrevious,
              Name: undefined,
            }));
          }}
          bolBlock
          autoFocus
        />

        <AecInput
          type={"textarea"}
          strLabel={hshLocalLabels.RTXT_FIELD_PERSONAL_SKILL}
          value={objValues.Skill ?? ""}
          onChange={(objEvent) => {
            const strSkill = objEvent.target.value;
            setObjValues((objPrevious) => ({
              ...objPrevious,
              Skill: strSkill,
            }));
          }}
          bolBlock
        />

        <AecInput
          type={"editor"}
          strLabel={hshLocalLabels.RTXT_FIELD_PERSONAL_NOTE}
          strValue={objValues.Note ?? ""}
          onChange={(objEvent) => {
            const strNote = objEvent.target.value;
            setObjValues((objPrevious) => ({ ...objPrevious, Note: strNote }));
          }}
          fncOnChange={handleEditorChange}
          bolBlock
        />

        <label className="procedure-form__field">
          <span className="procedure-form__label">
            {hshLocalLabels.RTXT_FIELD_PERSONAL_APPERANCE}
          </span>
          <input
            key={intFileInputKey}
            type="file"
            className="procedure-form__file"
            accept={SalBuildAcceptAttribute("image")}
            onChange={handleChangeFile}
          />
          <span className="procedure-form__hint">
            {hshLocalLabels.RTXT_FIELD_PERSONAL_APPERANCE_HINT}
          </span>
          {objErrors.Apperance ? (
            <span className="procedure-form__error" role="alert">
              {formatError(objErrors.Apperance)}
            </span>
          ) : null}
        </label>
      </form>
    </AecDialog>
  );
}

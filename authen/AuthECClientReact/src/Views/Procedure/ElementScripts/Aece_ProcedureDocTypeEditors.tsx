// One editor per editable document type. Each is a placeholder until its library
// is installed (see DOCS: ReactQuill for Word, SpreadJS for Excel). An editor
// receives the current content and reports new content with fncOnChange, so a
// real editor can replace the placeholder without touching the dialog or the store.
import { useState } from "react";
import type { ChangeEvent } from "react";
import { SalBuildDataUrl, SalReadFileAsBase64 } from "~/Gadgets/Aecg_File";
import { SalFormatLabel } from "~/Gadgets/Aecg_Localization";
import type { LabelTable } from "~/Gadgets/Aecg_Localization";
import {
  SalBuildAcceptAttribute,
  SalGetFileExtension,
  SalGetMimeType,
  validateDocFile,
} from "~/Models/Procedure/Aecm_Procedure";
import type { ProcedureDocContent, ProcedureDocDto } from "~/Models/Procedure/Aecm_Procedure";

export type ProcedureDocEditorProps = {
  objDoc: ProcedureDocDto;
  objContent: ProcedureDocContent;
  hshLocalLabels: LabelTable;
  fncOnChange: (objContent: ProcedureDocContent) => void;
};

// Lets the user replace the content with another file of the same type.
function ProcedureReplaceFile({ objDoc, hshLocalLabels, fncOnChange }: ProcedureDocEditorProps) {
  const [strMessage, setStrMessage] = useState("");
  const [bolError, setBolError] = useState(false);

  async function handleChangeFile(objEvent: ChangeEvent<HTMLInputElement>) {
    const objFile = objEvent.target.files?.[0];
    if (!objFile) return;
    try {
      const objError = validateDocFile(objDoc.strDocType, objFile.name, objFile.size);
      if (objError) {
        setBolError(true);
        setStrMessage(SalFormatLabel(hshLocalLabels[objError.strLabelKey], ...objError.arrArgs));
        return;
      }
      const strExtension = SalGetFileExtension(objFile.name);
      fncOnChange({
        strContentBase64: await SalReadFileAsBase64(objFile),
        strMimeType: SalGetMimeType(objDoc.strDocType, strExtension),
        strFileExtension: strExtension,
      });
      setBolError(false);
      setStrMessage(SalFormatLabel(hshLocalLabels.RTXT_EDITOR_FILE_REPLACED, objFile.name));
    } catch (ex) {
      console.error("Aece_ProcedureDocTypeEditors.tsx", ex);
      setBolError(true);
      setStrMessage(hshLocalLabels.RTXT_ERR_FILE_READ);
    } finally {
      objEvent.target.value = "";
    }
  }

  return (
    <label className="procedure-form__field">
      <span className="procedure-form__label">{hshLocalLabels.RTXT_EDITOR_REPLACE_FILE}</span>
      <input
        type="file"
        className="procedure-form__file"
        accept={SalBuildAcceptAttribute(objDoc.strDocType)}
        onChange={handleChangeFile}
      />
      {strMessage ? (
        <span
          className={bolError ? "procedure-form__error" : "procedure-form__hint"}
          role={bolError ? "alert" : "status"}
        >
          {strMessage}
        </span>
      ) : null}
    </label>
  );
}

function ProcedureEditorPlaceholder({
  strLabelKey,
  objProps,
}: {
  strLabelKey: string;
  objProps: ProcedureDocEditorProps;
}) {
  return (
    <div className="procedure-editor">
      <div className="procedure-editor__mount">
        <p>{objProps.hshLocalLabels[strLabelKey]}</p>
        {objProps.objContent.strContentBase64 ? null : (
          <p className="procedure-form__hint">{objProps.hshLocalLabels.RTXT_EDITOR_EMPTY_CONTENT}</p>
        )}
      </div>
      <ProcedureReplaceFile {...objProps} />
    </div>
  );
}

// TODO(ReactQuill): render the Word editor here and call fncOnChange with the new .docx.
export function Aece_ProcedureWordEditor(objProps: ProcedureDocEditorProps) {
  return <ProcedureEditorPlaceholder strLabelKey="RTXT_EDITOR_PLACEHOLDER_WORD" objProps={objProps} />;
}

// TODO(SpreadJS): render <SpreadSheets>, import the content, export with spread.export().
export function Aece_ProcedureExcelEditor(objProps: ProcedureDocEditorProps) {
  return <ProcedureEditorPlaceholder strLabelKey="RTXT_EDITOR_PLACEHOLDER_EXCEL" objProps={objProps} />;
}

// TODO(image library): add drawing / crop tools; the preview already works natively.
export function Aece_ProcedureImageEditor(objProps: ProcedureDocEditorProps) {
  const { objContent, hshLocalLabels } = objProps;
  return (
    <div className="procedure-editor">
      <div className="procedure-editor__mount">
        {objContent.strContentBase64 ? (
          <img
            className="procedure-editor__image"
            src={SalBuildDataUrl(objContent.strContentBase64, objContent.strMimeType)}
            alt={objProps.objDoc.strDocName}
          />
        ) : null}
        <p className="procedure-form__hint">{hshLocalLabels.RTXT_EDITOR_PLACEHOLDER_IMAGE}</p>
      </div>
      <ProcedureReplaceFile {...objProps} />
    </div>
  );
}

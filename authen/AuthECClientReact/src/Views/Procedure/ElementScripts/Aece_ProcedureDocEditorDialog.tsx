import { createElement, useState } from "react";
import type { ComponentType } from "react";
import { AecButton } from "~/Gadgets/Common/Components/Button";
import { AecDialog } from "~/Gadgets/Common/Components/Dialog";
import { SalFormatLabel } from "~/Gadgets/Aecg_Localization";
import type { LabelTable } from "~/Gadgets/Aecg_Localization";
import type {
  ProcedureDocContent,
  ProcedureDocDto,
  ProcedureDocType,
} from "~/Models/Procedure/Aecm_Procedure";
import {
  Aece_ProcedureExcelEditor,
  Aece_ProcedureImageEditor,
  Aece_ProcedureWordEditor,
} from "./Aece_ProcedureDocTypeEditors";
import type { ProcedureDocEditorProps } from "./Aece_ProcedureDocTypeEditors";

// Factory: document type -> editor. PDF has no editor.
const hshDocEditors: Partial<Record<ProcedureDocType, ComponentType<ProcedureDocEditorProps>>> = {
  word: Aece_ProcedureWordEditor,
  excel: Aece_ProcedureExcelEditor,
  image: Aece_ProcedureImageEditor,
};

export function SalGetProcedureDocEditor(
  strDocType: ProcedureDocType,
): ComponentType<ProcedureDocEditorProps> | null {
  return hshDocEditors[strDocType] ?? null;
}

type ProcedureDocEditorDialogProps = {
  objDoc: ProcedureDocDto;
  hshLocalLabels: LabelTable;
  onClose: () => void;
  fncOnApply: (strDocId: string, objContent: ProcedureDocContent) => void;
};

// Mount it with key={objDoc.strDocId} so the draft resets for each document.
export function Aece_ProcedureDocEditorDialog({
  objDoc,
  hshLocalLabels,
  onClose,
  fncOnApply,
}: ProcedureDocEditorDialogProps) {
  const [objContent, setObjContent] = useState<ProcedureDocContent>(() => ({
    strContentBase64: objDoc.strContentBase64,
    strMimeType: objDoc.strMimeType,
    strFileExtension: objDoc.strFileExtension,
  }));
  const [bolChanged, setBolChanged] = useState(false);
  const objEditor = SalGetProcedureDocEditor(objDoc.strDocType);

  function handleChange(objNewContent: ProcedureDocContent) {
    setObjContent(objNewContent);
    setBolChanged(true);
  }

  function handleApply() {
    if (bolChanged) fncOnApply(objDoc.strDocId, objContent);
    onClose();
  }

  return (
    <AecDialog
      bolOpen
      strSize="large"
      strTitle={SalFormatLabel(hshLocalLabels.RTXT_EDIT_TITLE, objDoc.strDocName)}
      onClose={onClose}
      objFooter={
        <>
          <AecButton strVariant="secondary" onClick={onClose}>
            {hshLocalLabels.RTXT_BTN_CANCEL}
          </AecButton>
          <AecButton onClick={handleApply} disabled={!bolChanged}>
            {hshLocalLabels.RTXT_BTN_APPLY}
          </AecButton>
        </>
      }
    >
      {objEditor
        ? createElement(objEditor, {
            objDoc,
            objContent,
            hshLocalLabels,
            fncOnChange: handleChange,
          })
        : null}
    </AecDialog>
  );
}

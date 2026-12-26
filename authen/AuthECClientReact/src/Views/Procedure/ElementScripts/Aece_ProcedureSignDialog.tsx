import { useState } from "react";
import { AecButton } from "~/Gadgets/Common/Components/Button";
import { AecDialog } from "~/Gadgets/Common/Components/Dialog";
import { SalFormatLabel } from "~/Gadgets/Aecg_Localization";
import type { LabelTable } from "~/Gadgets/Aecg_Localization";
import type { ProcedureDocDto } from "~/Models/Procedure/Aecm_Procedure";
import type { ProcedureSignDocValues } from "~/Models/Procedure/Aecm_ProcedureSign";
import { Aece_ProcedureSignaturePad } from "./Aece_ProcedureSignaturePad";

type ProcedureSignDialogProps = {
  objDoc: ProcedureDocDto;
  strSignerName: string;
  bolBusy: boolean;
  hshLocalLabels: LabelTable;
  onClose: () => void;
  fncOnConfirm: (objValues: ProcedureSignDocValues) => void;
};

export function Aece_ProcedureSignDialog({
  objDoc,
  strSignerName,
  bolBusy,
  hshLocalLabels,
  onClose,
  fncOnConfirm,
}: ProcedureSignDialogProps) {
  const [strSignature, setStrSignature] = useState("");
  // Only a PDF can hold the drawing; other files are signed with the name and date.
  const bolNeedsDrawing = objDoc.strDocType === "pdf";

  function handleConfirm() {
    fncOnConfirm({
      strDocId: objDoc.strDocId,
      strSignedBy: strSignerName,
      strSignatureBase64: bolNeedsDrawing ? strSignature : "",
    });
  }

  return (
    <AecDialog
      bolOpen
      strTitle={SalFormatLabel(hshLocalLabels.RTXT_SIGN_TITLE, objDoc.strDocName)}
      onClose={onClose}
      objFooter={
        <>
          <AecButton strVariant="secondary" onClick={onClose} disabled={bolBusy}>
            {hshLocalLabels.RTXT_BTN_CANCEL}
          </AecButton>
          <AecButton
            onClick={handleConfirm}
            bolLoading={bolBusy}
            disabled={bolNeedsDrawing && !strSignature}
          >
            {hshLocalLabels.RTXT_ACTION_SIGN}
          </AecButton>
        </>
      }
    >
      {bolNeedsDrawing ? (
        <Aece_ProcedureSignaturePad
          strHint={hshLocalLabels.RTXT_SIGN_PLACEHOLDER}
          strClearText={hshLocalLabels.RTXT_SIGN_CLEAR}
          fncOnChange={setStrSignature}
        />
      ) : null}
      <p>{SalFormatLabel(hshLocalLabels.RTXT_SIGN_CONFIRM_TEXT, strSignerName)}</p>
    </AecDialog>
  );
}

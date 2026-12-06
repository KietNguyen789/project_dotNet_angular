import { AecButton } from "~/Gadgets/Common/Components/Button";
import { AecDialog } from "~/Gadgets/Common/Components/Dialog";
import { SalFormatLabel } from "~/Gadgets/Aecg_Localization";
import type { LabelTable } from "~/Gadgets/Aecg_Localization";
import type { ProcedureDocDto } from "~/Models/Procedure/Aecm_Procedure";
import type { ProcedureSignDocValues } from "~/Models/Procedure/Aecm_ProcedureSign";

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
  function handleConfirm() {
    fncOnConfirm({
      strDocId: objDoc.strDocId,
      strSignedBy: strSignerName,
      // TODO(signature_pad): pass objPad.toDataURL() without the "data:...," prefix.
      strSignatureBase64: "",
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
          <AecButton onClick={handleConfirm} bolLoading={bolBusy}>
            {hshLocalLabels.RTXT_ACTION_SIGN}
          </AecButton>
        </>
      }
    >
      <div className="procedure-editor__mount procedure-editor__mount--signature">
        <p>{hshLocalLabels.RTXT_SIGN_PLACEHOLDER}</p>
      </div>
      <p>{SalFormatLabel(hshLocalLabels.RTXT_SIGN_CONFIRM_TEXT, strSignerName)}</p>
    </AecDialog>
  );
}

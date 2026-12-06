import { AecButton } from "~/Gadgets/Common/Components/Button";
import { AecDialog } from "~/Gadgets/Common/Components/Dialog";
import { SalFormatLabel } from "~/Gadgets/Aecg_Localization";
import type { LabelTable } from "~/Gadgets/Aecg_Localization";
import type { ProcedureDocDto } from "~/Models/Procedure/Aecm_Procedure";
import type { ProcedurePublicDocValues } from "~/Models/Procedure/Aecm_ProcedurePublic";

type ProcedurePublicDialogProps = {
  objDoc: ProcedureDocDto;
  bolBusy: boolean;
  hshLocalLabels: LabelTable;
  onClose: () => void;
  fncOnConfirm: (objValues: ProcedurePublicDocValues) => void;
};

export function Aece_ProcedurePublicDialog({
  objDoc,
  bolBusy,
  hshLocalLabels,
  onClose,
  fncOnConfirm,
}: ProcedurePublicDialogProps) {
  return (
    <AecDialog
      bolOpen
      strTitle={SalFormatLabel(hshLocalLabels.RTXT_PUBLIC_TITLE, objDoc.strDocName)}
      onClose={onClose}
      objFooter={
        <>
          <AecButton strVariant="secondary" onClick={onClose} disabled={bolBusy}>
            {hshLocalLabels.RTXT_BTN_CANCEL}
          </AecButton>
          <AecButton
            onClick={() => fncOnConfirm({ strDocId: objDoc.strDocId })}
            bolLoading={bolBusy}
          >
            {hshLocalLabels.RTXT_ACTION_PUBLIC}
          </AecButton>
        </>
      }
    >
      <p>{hshLocalLabels.RTXT_PUBLIC_CONFIRM_TEXT}</p>
    </AecDialog>
  );
}

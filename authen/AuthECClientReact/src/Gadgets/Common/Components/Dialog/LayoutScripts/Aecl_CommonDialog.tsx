import { Aece_CommonDialog } from "../ElementScripts/Aece_CommonDialog";
import type {
  CommonDialogProps,
  CommonDialogSize,
} from "../ElementScripts/Aece_CommonDialog";
import "../Styles/Aecs_CommonDialog.less";

export type { CommonDialogProps, CommonDialogSize };

export function AecDialog(objProps: CommonDialogProps) {
  return <Aece_CommonDialog {...objProps} />;
}

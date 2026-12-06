import { Aece_CommonButton } from "../ElementScripts/Aece_CommonButton";
import type {
  CommonButtonProps,
  CommonButtonSize,
  CommonButtonVariant,
} from "../ElementScripts/Aece_CommonButton";
import "../Styles/Aecs_CommonButton.less";

export type { CommonButtonProps, CommonButtonSize, CommonButtonVariant };

export function AecButton(objProps: CommonButtonProps) {
  return <Aece_CommonButton {...objProps} />;
}

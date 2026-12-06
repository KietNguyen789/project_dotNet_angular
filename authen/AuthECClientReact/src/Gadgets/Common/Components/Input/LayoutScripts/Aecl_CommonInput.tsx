import { Aece_CommonInput } from "../ElementScripts/Aece_CommonInput";
import type {
  CommonInputProps,
  CommonInputSize,
} from "../ElementScripts/Aece_CommonInput";
import "../Styles/Aecs_CommonInput.less";

export type { CommonInputProps, CommonInputSize };

export function AecInput(objProps: CommonInputProps) {
  return <Aece_CommonInput {...objProps} />;
}

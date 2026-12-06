import type { ComponentPropsWithRef } from "react";

export type CommonButtonVariant = "primary" | "secondary" | "ghost" | "danger";
export type CommonButtonSize = "small" | "medium" | "large";

export type CommonButtonProps = Omit<
  ComponentPropsWithRef<"button">,
  "className"
> & {
  strVariant?: CommonButtonVariant;
  strSize?: CommonButtonSize;
  strClassName?: string;
  bolLoading?: boolean;
  bolBlock?: boolean;
};

function buildButtonClassName(
  strVariant: CommonButtonVariant,
  strSize: CommonButtonSize,
  bolBlock: boolean,
  bolLoading: boolean,
  strClassName: string,
): string {
  const arrClassNames = [
    "common-button",
    `common-button--${strVariant}`,
    `common-button--${strSize}`,
    bolBlock ? "common-button--block" : "",
    bolLoading ? "common-button--loading" : "",
    strClassName,
  ];

  return arrClassNames.filter(Boolean).join(" ");
}

export function Aece_CommonButton(objProps: CommonButtonProps) {
  const {
    strVariant = "primary",
    strSize = "medium",
    strClassName = "",
    bolLoading = false,
    bolBlock = false,
    disabled: bolDisabled = false,
    type: strType = "button",
    children: objChildren = null,
    ...objRestProps
  } = objProps;
  const strButtonClassName = buildButtonClassName(
    strVariant,
    strSize,
    bolBlock,
    bolLoading,
    strClassName,
  );

  return (
    <button
      {...objRestProps}
      type={strType}
      className={strButtonClassName}
      disabled={bolDisabled || bolLoading}
      aria-busy={bolLoading || undefined}
    >
      {bolLoading ? (
        <span className="common-button__spinner" aria-hidden="true" />
      ) : null}
      {objChildren}
    </button>
  );
}

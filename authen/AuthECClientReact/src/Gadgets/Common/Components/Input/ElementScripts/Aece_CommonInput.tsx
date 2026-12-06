import { useId } from "react";
import type { ComponentPropsWithRef } from "react";
import { Editor } from "@tinymce/tinymce-react";
import {
  SalEncodeHtmlToBase64,
  SalDecodeBase64ToHtml,
} from "~/Gadgets/Aecg_RichText";

export type CommonRichTextProps = {
  strValue: string;
  strLabel?: string;
  fncOnChange: (strValue: string) => void;
};

const hshInit = {
  base_url: "/tinymce",
  suffix: ".min",
  height: 400,
  menubar: false,
  branding: false,
  plugins:
    "advlist autolink lists link image preview code fullscreen table wordcount",
  toolbar:
    "undo redo | bold italic underline | lineheight | bullist numlist | link image | code",
  line_height_formats: "1 1.2 1.5 1.75 2 2.5 3",
};

export type CommonInputSize = "small" | "medium" | "large";

export type CommonInputProps = Omit<
  ComponentPropsWithRef<"input">,
  "className" | "size"
> & {
  strError?: string;
  strClassName?: string;
  strValue?: string;
  strSize?: CommonInputSize;
  bolBlock?: boolean;
  strLabel?: string;
  fncOnChange?: (strHtml: string) => void;
};

function buildInputClassName(
  strSize: CommonInputSize,
  bolBlock: boolean,
  bolInvalid: boolean,
  strClassName: string,
): string {
  const arrClassNames = [
    "common-input",
    `common-input--${strSize}`,
    bolBlock ? "common-input--block" : "",
    bolInvalid ? "common-input--invalid" : "",
    strClassName,
  ];

  return arrClassNames.filter(Boolean).join(" ");
}

export function Aece_CommonInput(objProps: CommonInputProps) {
  const {
    strLabel = "",
    strError = "",
    strClassName = "",
    strSize = "medium",
    bolBlock = false,
    id: strProvidedId,
    disabled: bolDisabled = false,
    type = "text",
    strValue = "",
    fncOnChange,
    ...objRestProps
  } = objProps;
  const strGeneratedId = useId();
  const strInputId = strProvidedId ?? `common-input-${strGeneratedId}`;
  const strErrorId = `${strInputId}-error`;
  const bolInvalid = strError.length > 0;
  const strFieldClassName = [
    "common-input__field",
    bolBlock ? "common-input__field--block" : "",
  ]
    .filter(Boolean)
    .join(" ");
  const strInputClassName = buildInputClassName(
    strSize,
    bolBlock,
    bolInvalid,
    strClassName,
  );

  return (
    <div className={strFieldClassName}>
      {strLabel ? (
        <label className="common-input__label" htmlFor={strInputId}>
          {strLabel}
        </label>
      ) : null}

      {(() => {
        switch (type) {
          case "textarea":
            return (
              <textarea
                {...(objRestProps as ComponentPropsWithRef<"textarea">)}
                id={strInputId}
                className={strInputClassName}
                disabled={bolDisabled}
                aria-invalid={bolInvalid || undefined}
                aria-describedby={bolInvalid ? strErrorId : undefined}
              />
            );
          case "editor":
            return (
              <label className="common-rich-text">
                {strLabel ? (
                  <span className="common-rich-text__label">{strLabel}</span>
                ) : null}
                <Editor
                  licenseKey="gpl"
                  tinymceScriptSrc="/tinymce/tinymce.min.js"
                  value={strValue}
                  init={hshInit}
                  onEditorChange={
                    fncOnChange
                      ? (strHtml) => fncOnChange(strHtml)
                      : (strHtml) => {}
                  }
                />
              </label>
            );
          default:
            return (
              <input
                {...objRestProps}
                id={strInputId}
                className={strInputClassName}
                disabled={bolDisabled}
                type={type}
                aria-invalid={bolInvalid || undefined}
                aria-describedby={bolInvalid ? strErrorId : undefined}
              />
            );
        }
      })()}

      {bolInvalid ? (
        <p className="common-input__error" id={strErrorId}>
          {strError}
        </p>
      ) : null}
    </div>
  );
}

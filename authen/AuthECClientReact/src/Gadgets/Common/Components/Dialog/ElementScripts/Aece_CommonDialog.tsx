import { useEffect, useId } from "react";
import type { ReactNode } from "react";

export type CommonDialogSize = "medium" | "large";

export type CommonDialogProps = {
  bolOpen: boolean;
  strTitle: string;
  strSize?: CommonDialogSize;
  objFooter?: ReactNode;
  children?: ReactNode;
  onClose: () => void;
};

export function Aece_CommonDialog({
  bolOpen,
  strTitle,
  strSize = "medium",
  objFooter = null,
  children = null,
  onClose,
}: CommonDialogProps) {
  const strTitleId = useId();

  useEffect(() => {
    if (!bolOpen) return;
    const handleKeyDown = (objEvent: KeyboardEvent) => {
      if (objEvent.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [bolOpen, onClose]);

  if (!bolOpen) return null;

  return (
    <div className="common-dialog__overlay" onMouseDown={onClose}>
      <div
        className={`common-dialog common-dialog--${strSize}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={strTitleId}
        onMouseDown={(objEvent) => objEvent.stopPropagation()}
      >
        <header className="common-dialog__header">
          <h2 id={strTitleId} className="common-dialog__title">
            {strTitle}
          </h2>
          <button
            type="button"
            className="common-dialog__close"
            aria-label="Close"
            onClick={onClose}
          >
            &#215;
          </button>
        </header>
        <div className="common-dialog__body">{children}</div>
        {objFooter ? <footer className="common-dialog__footer">{objFooter}</footer> : null}
      </div>
    </div>
  );
}

import { useEffect, useRef } from "react";
import SignaturePad from "signature_pad";
import { AecButton } from "~/Gadgets/Common/Components/Button";

type ProcedureSignaturePadProps = {
  strHint: string;
  strClearText: string;
  // PNG as base64, or "" when the pad is empty.
  fncOnChange: (strSignatureBase64: string) => void;
};

export function Aece_ProcedureSignaturePad({
  strHint,
  strClearText,
  fncOnChange,
}: ProcedureSignaturePadProps) {
  const objCanvasRef = useRef<HTMLCanvasElement>(null);
  const objPadRef = useRef<SignaturePad | null>(null);

  useEffect(() => {
    const objCanvas = objCanvasRef.current;
    if (!objCanvas) return;
    // Match the screen density, otherwise the line looks blurred.
    const dblRatio = Math.max(window.devicePixelRatio || 1, 1);
    objCanvas.width = objCanvas.offsetWidth * dblRatio;
    objCanvas.height = objCanvas.offsetHeight * dblRatio;
    objCanvas.getContext("2d")?.scale(dblRatio, dblRatio);

    const objPad = new SignaturePad(objCanvas, { penColor: "#111827" });
    const handleEndStroke = () => {
      fncOnChange(objPad.toDataURL("image/png").split(",")[1] ?? "");
    };
    objPad.addEventListener("endStroke", handleEndStroke);
    objPadRef.current = objPad;
    return () => {
      objPad.removeEventListener("endStroke", handleEndStroke);
      objPad.off();
      objPadRef.current = null;
    };
  }, [fncOnChange]);

  function handleClear() {
    objPadRef.current?.clear();
    fncOnChange("");
  }

  return (
    <div className="signature-pad">
      <canvas ref={objCanvasRef} className="signature-pad__canvas" aria-label={strHint} />
      <div className="signature-pad__footer">
        <span>{strHint}</span>
        <AecButton strVariant="secondary" strSize="small" onClick={handleClear}>
          {strClearText}
        </AecButton>
      </div>
    </div>
  );
}

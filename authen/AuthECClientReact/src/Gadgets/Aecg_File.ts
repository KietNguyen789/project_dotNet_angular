// Gadgets/Aecg_File.ts
// Browser file helpers: read a File as base64, base64 -> Blob, trigger a download,
// and build a blank image. Shared by every module that handles files.

export function SalReadFileAsBase64(objFile: File): Promise<string> {
  return new Promise((fncResolve, fncReject) => {
    const objReader = new FileReader();
    objReader.onload = () => {
      const strDataUrl = String(objReader.result ?? "");
      const intCommaIndex = strDataUrl.indexOf(",");
      fncResolve(intCommaIndex >= 0 ? strDataUrl.substring(intCommaIndex + 1) : "");
    };
    objReader.onerror = () => fncReject(objReader.error ?? new Error("File read failed"));
    objReader.readAsDataURL(objFile);
  });
}

export function SalBase64ToBlob(strBase64: string, strMimeType: string): Blob {
  const strBinary = atob(strBase64);
  const arrBytes = new Uint8Array(strBinary.length);
  for (let intIndex = 0; intIndex < strBinary.length; intIndex++) {
    arrBytes[intIndex] = strBinary.charCodeAt(intIndex);
  }
  return new Blob([arrBytes], { type: strMimeType });
}

export function SalBuildDataUrl(strBase64: string, strMimeType: string): string {
  return `data:${strMimeType};base64,${strBase64}`;
}

export function SalDownloadBase64File(
  strBase64: string,
  strMimeType: string,
  strFileName: string,
): void {
  let strObjectUrl = "";
  const objAnchor = document.createElement("a");
  try {
    strObjectUrl = URL.createObjectURL(SalBase64ToBlob(strBase64, strMimeType));
    objAnchor.href = strObjectUrl;
    objAnchor.download = strFileName;
    document.body.appendChild(objAnchor);
    objAnchor.click();
  } finally {
    objAnchor.remove();
    // Give the browser a moment to start the download before releasing the URL.
    if (strObjectUrl) setTimeout(() => URL.revokeObjectURL(strObjectUrl), 1000);
  }
}

// White PNG used as the starting content of a new image document.
export function SalCreateBlankImageBase64(intWidth = 800, intHeight = 600): string {
  const objCanvas = document.createElement("canvas");
  objCanvas.width = intWidth;
  objCanvas.height = intHeight;
  const objContext = objCanvas.getContext("2d");
  if (objContext) {
    objContext.fillStyle = "#ffffff";
    objContext.fillRect(0, 0, intWidth, intHeight);
  }
  const strDataUrl = objCanvas.toDataURL("image/png");
  return strDataUrl.substring(strDataUrl.indexOf(",") + 1);
}

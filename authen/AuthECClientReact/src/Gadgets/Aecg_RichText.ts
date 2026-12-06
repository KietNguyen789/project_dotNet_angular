export function SalEncodeHtmlToBase64(strHtml: string): string {
  const arrBytes = new TextEncoder().encode(strHtml ?? "");
  let strBinary = "";
  for (let intIndex = 0; intIndex < arrBytes.length; intIndex++) {
    strBinary += String.fromCharCode(arrBytes[intIndex]);
  }
  return btoa(strBinary);
}

export function SalDecodeBase64ToHtml(strBase64: string): string {
  const strBinary = atob(strBase64 ?? "");
  const arrBytes = new Uint8Array(strBinary.length);
  for (let intIndex = 0; intIndex < strBinary.length; intIndex++) {
    arrBytes[intIndex] = strBinary.charCodeAt(intIndex);
  }
  return new TextDecoder().decode(arrBytes);
}

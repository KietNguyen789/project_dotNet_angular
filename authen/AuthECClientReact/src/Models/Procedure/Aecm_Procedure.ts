// Models/Procedure/Aecm_Procedure.ts
// Shared types and business rules of the Procedure module (Init -> Sign -> Public).

export type ProcedureDocType = "pdf" | "word" | "excel" | "image";
export type ProcedureDocStatus = "draft" | "saved" | "signed" | "published";
export type ProcedureDocAction =
  | "edit"
  | "download"
  | "save"
  | "sign"
  | "public";
export type ProcedurePageKey = "init" | "sign" | "public" | "personalinit";

export interface ProcedureDocDto {
  strDocId: string;
  strOwnerId: string;
  strDocName: string;
  strDocType: ProcedureDocType;
  strMimeType: string;
  strFileExtension: string;
  // File bytes as base64 ("" = blank Word/Excel document not filled in yet).
  strContentBase64: string;
  strStatus: ProcedureDocStatus;
  // true while the table holds changes that are not in the user's storage yet.
  bolDirty: boolean;
  strCreatedAt: string;
  strUpdatedAt: string;
  strSignedBy: string;
  strSignedAt: string;
  strPublishedAt: string;
}

// Content produced by an editor or by an uploaded file.
export interface ProcedureDocContent {
  strContentBase64: string;
  strMimeType: string;
  strFileExtension: string;
}

// A message kept as a resource key so the view renders it in the current language.
export interface ProcedureMessage {
  strType: "notice" | "error";
  strLabelKey: string;
  arrArgs: Array<string | number>;
}

export interface ProcedureState {
  arrDocs: ProcedureDocDto[];
  strStatus: "idle" | "loading" | "failed";
  strBusyDocId: string | null;
  objMessage: ProcedureMessage | null;
}

// ---- Strategy per document type -------------------------------------------

export interface ProcedureDocTypeStrategy {
  strDocType: ProcedureDocType;
  strLabelKey: string;
  // extension -> MIME type; the first entry is the default for new documents.
  hshMimeTypes: Record<string, string>;
  bolEditable: boolean;
  bolRequiresFile: boolean;
}

export const hshProcedureDocTypes: Record<
  ProcedureDocType,
  ProcedureDocTypeStrategy
> = {
  pdf: {
    strDocType: "pdf",
    strLabelKey: "RTXT_DOC_TYPE_PDF",
    hshMimeTypes: { pdf: "application/pdf" },
    bolEditable: false,
    bolRequiresFile: true,
  },
  word: {
    strDocType: "word",
    strLabelKey: "RTXT_DOC_TYPE_WORD",
    hshMimeTypes: {
      docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      doc: "application/msword",
    },
    bolEditable: true,
    bolRequiresFile: false,
  },
  excel: {
    strDocType: "excel",
    strLabelKey: "RTXT_DOC_TYPE_EXCEL",
    hshMimeTypes: {
      xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      xls: "application/vnd.ms-excel",
    },
    bolEditable: true,
    bolRequiresFile: false,
  },
  image: {
    strDocType: "image",
    strLabelKey: "RTXT_DOC_TYPE_IMAGE",
    hshMimeTypes: {
      png: "image/png",
      jpg: "image/jpeg",
      jpeg: "image/jpeg",
      gif: "image/gif",
      webp: "image/webp",
      bmp: "image/bmp",
    },
    bolEditable: true,
    bolRequiresFile: false,
  },
};

export const arrProcedureDocTypes = Object.keys(
  hshProcedureDocTypes,
) as ProcedureDocType[];

export const INT_DOC_NAME_MAX_LENGTH = 200;
export const INT_DOC_MAX_FILE_SIZE_MB = 10;
const INT_DOC_MAX_FILE_SIZE = INT_DOC_MAX_FILE_SIZE_MB * 1024 * 1024;

export function SalGetFileExtension(strFileName: string): string {
  const intDotIndex = strFileName.lastIndexOf(".");
  return intDotIndex > 0
    ? strFileName.substring(intDotIndex + 1).toLowerCase()
    : "";
}

export function SalDetectDocType(strFileName: string): ProcedureDocType | null {
  const strExtension = SalGetFileExtension(strFileName);
  return (
    arrProcedureDocTypes.find((strDocType) =>
      Object.hasOwn(
        hshProcedureDocTypes[strDocType].hshMimeTypes,
        strExtension,
      ),
    ) ?? null
  );
}

export function SalGetDefaultExtension(strDocType: ProcedureDocType): string {
  return Object.keys(hshProcedureDocTypes[strDocType].hshMimeTypes)[0];
}

export function SalGetMimeType(
  strDocType: ProcedureDocType,
  strExtension: string,
): string {
  const hshMimeTypes = hshProcedureDocTypes[strDocType].hshMimeTypes;
  return (
    hshMimeTypes[strExtension] ??
    hshMimeTypes[SalGetDefaultExtension(strDocType)]
  );
}

// Value for <input type="file" accept="...">, e.g. ".docx,.doc".
export function SalBuildAcceptAttribute(strDocType: ProcedureDocType): string {
  return Object.keys(hshProcedureDocTypes[strDocType].hshMimeTypes)
    .map((strExtension) => `.${strExtension}`)
    .join(",");
}

// Download name: the document name plus its extension (not added twice).
export function SalBuildDocFileName(objDoc: ProcedureDocDto): string {
  const strSuffix = `.${objDoc.strFileExtension}`;
  return objDoc.strDocName.toLowerCase().endsWith(strSuffix)
    ? objDoc.strDocName
    : `${objDoc.strDocName}${strSuffix}`;
}

export interface ProcedureValidationError {
  strLabelKey: string;
  arrArgs: Array<string | number>;
}

// Checks that an uploaded file fits the document type and the size limit.
export function validateDocFile(
  strDocType: ProcedureDocType,
  strFileName: string,
  intFileSize: number,
): ProcedureValidationError | null {
  if (SalDetectDocType(strFileName) !== strDocType) {
    return {
      strLabelKey: "RTXT_ERR_FILE_TYPE_MISMATCH",
      arrArgs: [SalBuildAcceptAttribute(strDocType)],
    };
  }
  if (intFileSize > INT_DOC_MAX_FILE_SIZE) {
    return {
      strLabelKey: "RTXT_ERR_FILE_TOO_LARGE",
      arrArgs: [INT_DOC_MAX_FILE_SIZE_MB],
    };
  }
  return null;
}

// ---- Strategy per page -----------------------------------------------------

// Each page model (Init / Sign / Public) provides one of these.
export interface ProcedurePageConfig {
  strPageKey: ProcedurePageKey;
  strTitleKey: string;
  strDescriptionKey: string;
  arrVisibleStatuses: ProcedureDocStatus[];
  arrActions: ProcedureDocAction[];
}

// Statuses a page asks the server for: "draft" only exists in the table, never on the server.
export function SalGetStoredStatuses(
  objPageConfig: ProcedurePageConfig,
): ProcedureDocStatus[] {
  return objPageConfig.arrVisibleStatuses.filter(
    (strStatus) => strStatus !== "draft",
  );
}

export function SalFilterDocsForPage(
  arrDocs: ProcedureDocDto[],
  objPageConfig: ProcedurePageConfig,
): ProcedureDocDto[] {
  return arrDocs.filter((objDoc) =>
    objPageConfig.arrVisibleStatuses.includes(objDoc.strStatus),
  );
}

// Whether an action button is enabled for a document (rules shared by all pages).
export function SalIsDocActionEnabled(
  strAction: ProcedureDocAction,
  objDoc: ProcedureDocDto,
): boolean {
  switch (strAction) {
    case "edit":
      return (
        hshProcedureDocTypes[objDoc.strDocType].bolEditable &&
        objDoc.strStatus !== "signed" &&
        objDoc.strStatus !== "published"
      );
    case "download":
      return objDoc.strContentBase64.length > 0;
    case "save":
      return objDoc.bolDirty;
    case "sign":
      return objDoc.strStatus === "saved" && !objDoc.bolDirty;
    case "public":
      return objDoc.strStatus === "signed";
    default:
      return false;
  }
}

export function SalNewDocId(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).substring(2)}`;
}

// A new document only lives in the table (draft) until the user saves it.
export function buildNewProcedureDoc(
  strDocName: string,
  strDocType: ProcedureDocType,
  objContent: ProcedureDocContent,
  strOwnerId: string,
): ProcedureDocDto {
  const strNow = new Date().toISOString();
  return {
    strDocId: SalNewDocId(),
    strOwnerId,
    strDocName: strDocName.trim(),
    strDocType,
    strMimeType: objContent.strMimeType,
    strFileExtension: objContent.strFileExtension,
    strContentBase64: objContent.strContentBase64,
    strStatus: "draft",
    bolDirty: true,
    strCreatedAt: strNow,
    strUpdatedAt: strNow,
    strSignedBy: "",
    strSignedAt: "",
    strPublishedAt: "",
  };
}

// Merge documents loaded from storage with what the table already holds:
// unsaved drafts and unsaved edits stay, everything else comes from storage.
export function mergeProcedureDocs(
  arrCurrent: ProcedureDocDto[],
  arrStored: ProcedureDocDto[],
): ProcedureDocDto[] {
  const hshDirty = new Map(
    arrCurrent
      .filter((objDoc) => objDoc.bolDirty)
      .map((objDoc) => [objDoc.strDocId, objDoc]),
  );
  const arrMerged = arrStored.map(
    (objDoc) => hshDirty.get(objDoc.strDocId) ?? objDoc,
  );
  const hshStoredIds = new Set(arrStored.map((objDoc) => objDoc.strDocId));
  const arrDraftsOnly = [...hshDirty.values()].filter(
    (objDoc) => !hshStoredIds.has(objDoc.strDocId),
  );
  return [...arrDraftsOnly, ...arrMerged].sort((objA, objB) =>
    objB.strCreatedAt.localeCompare(objA.strCreatedAt),
  );
}

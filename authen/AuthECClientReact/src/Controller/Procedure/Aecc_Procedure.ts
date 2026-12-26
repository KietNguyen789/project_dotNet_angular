// Controller/Procedure/Aecc_Procedure.ts
// Facade over the user's document storage. Views and thunks only call SalAjx*.
//
// The backend has no document API yet, so documents are kept per user in the
// browser (IndexedDB) through the ProcedureDocStorage strategy below. When the
// API exists, add an implementation that calls it with `http` from
// ~/Gadgets/Common/Aceg_Api and switch `objDocStorage`; nothing else changes.
import { AecIndexedDbStore } from "~/Gadgets/Aecg_IndexedDbStore";
import { SalGetStoredSession } from "~/Gadgets/Aceg_AuthStorage";
import type {
  ProcedureDocDto,
  ProcedureDocStatus,
} from "~/Models/Procedure/Aecm_Procedure";
import type { ProcedureSignDocValues } from "~/Models/Procedure/Aecm_ProcedureSign";
import type { ProcedurePublicDocValues } from "~/Models/Procedure/Aecm_ProcedurePublic";
import { http } from "~/Gadgets/Common/Aceg_Api";

interface ProcedureDocStorage {
  getListByOwner(strOwnerId: string): Promise<ProcedureDocDto[]>;
  getById(strDocId: string): Promise<ProcedureDocDto | undefined>;
  save(objDoc: ProcedureDocDto): Promise<ProcedureDocDto>;
}

// function createIndexedDbDocStorage(): ProcedureDocStorage {
//   const objStore = AecIndexedDbStore.getInstance<ProcedureDocDto>({
//     strDbName: "aec_procedure",
//     strStoreName: "documents",
//     strKeyPath: "strDocId",
//     arrIndexes: ["strOwnerId"],
//   });
//   return {
//     getListByOwner: (strOwnerId) => objStore.getAllByIndex("strOwnerId", strOwnerId),
//     getById: (strDocId) => objStore.get(strDocId),
//     save: (objDoc) => objStore.put(objDoc),
//   };
// }

//const objDocStorage: ProcedureDocStorage = createIndexedDbDocStorage();

export function SalGetCurrentUserId(): string {
  return SalGetStoredSession()?.user?.id ?? "anonymous";
}

export function SalGetCurrentUserName(): string {
  const objUser = SalGetStoredSession()?.user;
  return (
    objUser?.fullName || objUser?.username || objUser?.email || "anonymous"
  );
}

// Documents of the current user. Each page passes the statuses it shows
// (e.g. ["saved", "signed"]); no statuses = every document.
export async function SalAjxGetProcedureDocList(
  arrStatuses: ProcedureDocStatus[] = [],
): Promise<ProcedureDocDto[]> {
  const strQuery =
    arrStatuses.length > 0
      ? `?${new URLSearchParams({ strStatuses: arrStatuses.join(",") })}`
      : "";
  return await http<ProcedureDocDto[]>(
    `/p_procedure.ctr/get_list_use${strQuery}`,
  );
}

// Saves the document (with its current type and content) into the user's storage.
export async function SalAjxSaveProcedureDoc(
  objDoc: ProcedureDocDto,
): Promise<ProcedureDocDto> {
  if (objDoc.strStatus === "signed" || objDoc.strStatus === "published") {
    throw new Error("A signed document cannot be changed");
  }
  const strBody = JSON.stringify({
    ...objDoc,
    strOwnerId: SalGetCurrentUserId(),
    strStatus: "saved",
    bolDirty: false,
    strUpdatedAt: new Date().toISOString(),
  });

  return await http<ProcedureDocDto>("/p_procedure.ctr/update_procedure", {
    method: "POST",
    body: strBody,
    headers: {},
  });
  //objDocStorage.save();
}

// The server checks the owner and the status, and sets the signer and the dates itself.
export async function SalAjxSignProcedureDoc(
  objValues: ProcedureSignDocValues,
): Promise<ProcedureDocDto> {
  return await http<ProcedureDocDto>("/p_procedure.ctr/update_sign_procedure", {
    method: "POST",
    body: JSON.stringify({
      strDocId: objValues.strDocId,
      strSignatureBase64: objValues.strSignatureBase64,
    }),
  });
}

export async function SalAjxPublicProcedureDoc(
  objValues: ProcedurePublicDocValues,
): Promise<ProcedureDocDto> {
  return await http<ProcedureDocDto>(
    "/p_procedure.ctr/update_public_procedure",
    {
      method: "POST",
      body: JSON.stringify({ strDocId: objValues.strDocId }),
    },
  );
}

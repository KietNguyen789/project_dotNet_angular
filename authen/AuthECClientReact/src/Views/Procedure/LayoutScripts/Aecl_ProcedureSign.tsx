import { useCallback, useEffect, useMemo, useState } from "react";
import { useAppDispatch, useAppSelector } from "~/Gadgets/Aecg_Store";
import { SalGetLocalLabels } from "~/Gadgets/Aecg_Localization";
import { STR_PROCEDURE_RESOURCE } from "~/Resources/Aecr_Procedure";
import { SalGetCurrentUserName } from "~/Controller/Procedure/Aecc_Procedure";
import {
  SalFilterDocsForPage,
  SalGetStoredStatuses,
} from "~/Models/Procedure/Aecm_Procedure";
import type { ProcedureDocAction, ProcedureDocDto } from "~/Models/Procedure/Aecm_Procedure";
import { objProcedureSignPage } from "~/Models/Procedure/Aecm_ProcedureSign";
import type { ProcedureSignDocValues } from "~/Models/Procedure/Aecm_ProcedureSign";
import {
  GetProcedureDocListThunk,
  SignProcedureDocThunk,
} from "~/Store/Procedure/Aecc_ProcedureThunk";
import {
  selectProcedureBusyDocId,
  selectProcedureDocs,
  selectProcedureLoading,
} from "~/Store/Procedure/Aecu_ProcedureSelector";
import { Aece_ProcedureDocTable } from "../ElementScripts/Aece_ProcedureDocTable";
import { Aece_ProcedureSignDialog } from "../ElementScripts/Aece_ProcedureSignDialog";

export function Aecl_ProcedureSign() {
  const hshLocalLabels = useMemo(() => SalGetLocalLabels(STR_PROCEDURE_RESOURCE), []);
  const fncDispatch = useAppDispatch();
  const arrAllDocs = useAppSelector(selectProcedureDocs);
  const bolLoading = useAppSelector(selectProcedureLoading);
  const strBusyDocId = useAppSelector(selectProcedureBusyDocId);
  const [strSignDocId, setStrSignDocId] = useState<string | null>(null);

  // Load this page's documents: saved (to sign) and signed.
  useEffect(() => {
    const objRequest = fncDispatch(
      GetProcedureDocListThunk(SalGetStoredStatuses(objProcedureSignPage)),
    );
    return () => objRequest.abort();
  }, [fncDispatch]);

  const arrDocs = useMemo(
    () => SalFilterDocsForPage(arrAllDocs, objProcedureSignPage),
    [arrAllDocs],
  );
  const objSignDoc = arrDocs.find((objDoc) => objDoc.strDocId === strSignDocId) ?? null;

  const handleAction = useCallback((strAction: ProcedureDocAction, objDoc: ProcedureDocDto) => {
    if (strAction === "sign") setStrSignDocId(objDoc.strDocId);
  }, []);

  async function handleConfirmSign(objValues: ProcedureSignDocValues) {
    try {
      await fncDispatch(SignProcedureDocThunk(objValues)).unwrap();
      setStrSignDocId(null);
    } catch (ex) {
      // The slice already shows the error message; keep the dialog open to retry.
      console.error("Aecl_ProcedureSign.tsx", ex);
    }
  }

  return (
    <section className="procedure-section">
      <div className="procedure-section__toolbar">
        <p className="procedure-section__desc">{hshLocalLabels.RTXT_PROCEDURE_SIGN_DESC}</p>
      </div>

      <Aece_ProcedureDocTable
        arrDocs={arrDocs}
        objPageConfig={objProcedureSignPage}
        hshLocalLabels={hshLocalLabels}
        bolLoading={bolLoading}
        strBusyDocId={strBusyDocId}
        fncOnAction={handleAction}
      />

      {objSignDoc ? (
        <Aece_ProcedureSignDialog
          objDoc={objSignDoc}
          strSignerName={SalGetCurrentUserName()}
          bolBusy={strBusyDocId === objSignDoc.strDocId}
          hshLocalLabels={hshLocalLabels}
          onClose={() => setStrSignDocId(null)}
          fncOnConfirm={handleConfirmSign}
        />
      ) : null}
    </section>
  );
}

import { useCallback, useEffect, useMemo, useState } from "react";
import { useAppDispatch, useAppSelector } from "~/Gadgets/Aecg_Store";
import { SalGetLocalLabels } from "~/Gadgets/Aecg_Localization";
import { STR_PROCEDURE_RESOURCE } from "~/Resources/Aecr_Procedure";
import {
  SalFilterDocsForPage,
  SalGetStoredStatuses,
} from "~/Models/Procedure/Aecm_Procedure";
import type { ProcedureDocAction, ProcedureDocDto } from "~/Models/Procedure/Aecm_Procedure";
import { objProcedurePublicPage } from "~/Models/Procedure/Aecm_ProcedurePublic";
import type { ProcedurePublicDocValues } from "~/Models/Procedure/Aecm_ProcedurePublic";
import {
  GetProcedureDocListThunk,
  PublicProcedureDocThunk,
} from "~/Store/Procedure/Aecc_ProcedureThunk";
import {
  selectProcedureBusyDocId,
  selectProcedureDocs,
  selectProcedureLoading,
} from "~/Store/Procedure/Aecu_ProcedureSelector";
import { Aece_ProcedureDocTable } from "../ElementScripts/Aece_ProcedureDocTable";
import { Aece_ProcedurePublicDialog } from "../ElementScripts/Aece_ProcedurePublicDialog";

export function Aecl_ProcedurePublic() {
  const hshLocalLabels = useMemo(() => SalGetLocalLabels(STR_PROCEDURE_RESOURCE), []);
  const fncDispatch = useAppDispatch();
  const arrAllDocs = useAppSelector(selectProcedureDocs);
  const bolLoading = useAppSelector(selectProcedureLoading);
  const strBusyDocId = useAppSelector(selectProcedureBusyDocId);
  const [strPublicDocId, setStrPublicDocId] = useState<string | null>(null);

  // Load this page's documents: signed (to publish) and published.
  useEffect(() => {
    const objRequest = fncDispatch(
      GetProcedureDocListThunk(SalGetStoredStatuses(objProcedurePublicPage)),
    );
    return () => objRequest.abort();
  }, [fncDispatch]);

  const arrDocs = useMemo(
    () => SalFilterDocsForPage(arrAllDocs, objProcedurePublicPage),
    [arrAllDocs],
  );
  const objPublicDoc = arrDocs.find((objDoc) => objDoc.strDocId === strPublicDocId) ?? null;

  const handleAction = useCallback((strAction: ProcedureDocAction, objDoc: ProcedureDocDto) => {
    if (strAction === "public") setStrPublicDocId(objDoc.strDocId);
  }, []);

  async function handleConfirmPublic(objValues: ProcedurePublicDocValues) {
    try {
      await fncDispatch(PublicProcedureDocThunk(objValues)).unwrap();
      setStrPublicDocId(null);
    } catch (ex) {
      // The slice already shows the error message; keep the dialog open to retry.
      console.error("Aecl_ProcedurePublic.tsx", ex);
    }
  }

  return (
    <section className="procedure-section">
      <div className="procedure-section__toolbar">
        <p className="procedure-section__desc">{hshLocalLabels.RTXT_PROCEDURE_PUBLIC_DESC}</p>
      </div>

      <Aece_ProcedureDocTable
        arrDocs={arrDocs}
        objPageConfig={objProcedurePublicPage}
        hshLocalLabels={hshLocalLabels}
        bolLoading={bolLoading}
        strBusyDocId={strBusyDocId}
        fncOnAction={handleAction}
      />

      {objPublicDoc ? (
        <Aece_ProcedurePublicDialog
          objDoc={objPublicDoc}
          bolBusy={strBusyDocId === objPublicDoc.strDocId}
          hshLocalLabels={hshLocalLabels}
          onClose={() => setStrPublicDocId(null)}
          fncOnConfirm={handleConfirmPublic}
        />
      ) : null}
    </section>
  );
}

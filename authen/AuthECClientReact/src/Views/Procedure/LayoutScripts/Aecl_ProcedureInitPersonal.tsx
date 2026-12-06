import { useCallback, useEffect, useMemo, useState } from "react";
import { AecButton } from "~/Gadgets/Common/Components/Button";
import { useAppDispatch, useAppSelector } from "~/Gadgets/Aecg_Store";
import { SalGetLocalLabels } from "~/Gadgets/Aecg_Localization";
import { STR_PROCEDURE_RESOURCE } from "~/Resources/Aecr_Procedure";
import { SalGetCurrentUserId } from "~/Controller/Procedure/Aecc_Procedure";
import {
  SalFilterDocsForPage,
  SalGetStoredStatuses,
} from "~/Models/Procedure/Aecm_Procedure";
import type {
  ProcedureDocAction,
  ProcedureDocContent,
  ProcedureDocDto,
} from "~/Models/Procedure/Aecm_Procedure";
import { objProcedureInitPage } from "~/Models/Procedure/Aecm_ProcedureInit";
import {
  GetProcedureDocListThunk,
  SaveProcedureDocThunk,
} from "~/Store/Procedure/Aecc_ProcedureThunk";
import {
  docContentChanged,
  docCreated,
} from "~/Store/Procedure/Aecm_ProcedureSlice";
import {
  selectProcedureBusyDocId,
  selectProcedureDocs,
  selectProcedureLoading,
} from "~/Store/Procedure/Aecu_ProcedureSelector";
import { Aece_ProcedureDocTable } from "../ElementScripts/Aece_ProcedureDocTable";
import { Aece_ProcedureCreateDocDialog } from "../ElementScripts/Aece_ProcedureCreateDocDialog";
import { Aece_ProcedureDocEditorDialog } from "../ElementScripts/Aece_ProcedureDocEditorDialog";
import { Aece_ProcedureCreatePersonalDialog } from "../ElementScripts/Aece_ProcedureCreatePersonalDialog";

export function Aecl_ProcedureInitPersonal() {
  const hshLocalLabels = useMemo(
    () => SalGetLocalLabels(STR_PROCEDURE_RESOURCE),
    [],
  );
  const fncDispatch = useAppDispatch();
  const arrAllDocs = useAppSelector(selectProcedureDocs);
  const bolLoading = useAppSelector(selectProcedureLoading);
  const strBusyDocId = useAppSelector(selectProcedureBusyDocId);
  const [bolCreateOpen, setBolCreateOpen] = useState(false);
  const [strEditDocId, setStrEditDocId] = useState<string | null>(null);

  // Load this page's documents (saved ones; unsaved drafts only live in the table).
  useEffect(() => {
    const objRequest = fncDispatch(
      GetProcedureDocListThunk(SalGetStoredStatuses(objProcedureInitPage)),
    );
    return () => objRequest.abort();
  }, [fncDispatch]);

  const arrDocs = useMemo(
    () => SalFilterDocsForPage(arrAllDocs, objProcedureInitPage),
    [arrAllDocs],
  );
  const objEditDoc =
    arrDocs.find((objDoc) => objDoc.strDocId === strEditDocId) ?? null;

  const handleAction = useCallback(
    (strAction: ProcedureDocAction, objDoc: ProcedureDocDto) => {
      try {
        if (strAction === "edit") setStrEditDocId(objDoc.strDocId);
        else if (strAction === "save")
          void fncDispatch(SaveProcedureDocThunk(objDoc));
      } catch (ex) {
        console.error("Aecl_ProcedureInit.tsx", ex);
      }
    },
    [fncDispatch],
  );

  function handleCreate(objDoc: ProcedureDocDto) {
    //fncDispatch(docCreated(objDoc));
    fncDispatch(GetProcedureDocListThunk());
    setBolCreateOpen(false);
  }

  function handleApplyEdit(strDocId: string, objContent: ProcedureDocContent) {
    fncDispatch(docContentChanged({ strDocId, objContent }));
  }

  return (
    <section className="procedure-section">
      <div className="procedure-section__toolbar">
        <p className="procedure-section__desc">
          {hshLocalLabels.RTXT_PROCEDURE_INIT_DESC}
        </p>
        <AecButton onClick={() => setBolCreateOpen(true)}>
          {hshLocalLabels.RTXT_ACTION_CREATE}
        </AecButton>
      </div>

      <Aece_ProcedureDocTable
        arrDocs={arrDocs}
        objPageConfig={objProcedureInitPage}
        hshLocalLabels={hshLocalLabels}
        bolLoading={bolLoading}
        strBusyDocId={strBusyDocId}
        fncOnAction={handleAction}
      />

      <Aece_ProcedureCreatePersonalDialog
        bolOpen={bolCreateOpen}
        strOwnerId={SalGetCurrentUserId()}
        hshLocalLabels={hshLocalLabels}
        onClose={() => setBolCreateOpen(false)}
        fncOnCreate={handleCreate}
      />

      {objEditDoc ? (
        <Aece_ProcedureDocEditorDialog
          key={objEditDoc.strDocId}
          objDoc={objEditDoc}
          hshLocalLabels={hshLocalLabels}
          onClose={() => setStrEditDocId(null)}
          fncOnApply={handleApplyEdit}
        />
      ) : null}
    </section>
  );
}

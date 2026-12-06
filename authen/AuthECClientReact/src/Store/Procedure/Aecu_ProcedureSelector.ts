// Store/Procedure/Aecu_ProcedureSelector.ts
import { createSelector } from "@reduxjs/toolkit";
import type { RootState } from "~/Gadgets/Aecg_Store";

const selectProcedureState = (s: RootState) => s.procedure;

export const selectProcedureDocs = createSelector(
  selectProcedureState,
  (procedureState) => procedureState.arrDocs,
);
export const selectProcedureLoading = createSelector(
  selectProcedureState,
  (procedureState) => procedureState.strStatus === "loading",
);
export const selectProcedureBusyDocId = createSelector(
  selectProcedureState,
  (procedureState) => procedureState.strBusyDocId,
);
export const selectProcedureMessage = createSelector(
  selectProcedureState,
  (procedureState) => procedureState.objMessage,
);

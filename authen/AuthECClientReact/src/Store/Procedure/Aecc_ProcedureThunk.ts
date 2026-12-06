// Store/Procedure/Aecc_ProcedureThunk.ts
import { createAsyncThunk } from "@reduxjs/toolkit";
import {
  SalAjxGetProcedureDocList,
  SalAjxPublicProcedureDoc,
  SalAjxSaveProcedureDoc,
  SalAjxSignProcedureDoc,
} from "~/Controller/Procedure/Aecc_Procedure";
import type {
  ProcedureDocDto,
  ProcedureDocStatus,
} from "~/Models/Procedure/Aecm_Procedure";
import type { ProcedureSignDocValues } from "~/Models/Procedure/Aecm_ProcedureSign";
import type { ProcedurePublicDocValues } from "~/Models/Procedure/Aecm_ProcedurePublic";

// The argument is optional: no statuses = every document.
export const GetProcedureDocListThunk = createAsyncThunk(
  "procedure/getList",
  async (arrStatuses: ProcedureDocStatus[] | undefined) =>
    await SalAjxGetProcedureDocList(arrStatuses),
);

export const SaveProcedureDocThunk = createAsyncThunk(
  "procedure/save",
  async (objDoc: ProcedureDocDto) => await SalAjxSaveProcedureDoc(objDoc),
);

export const SignProcedureDocThunk = createAsyncThunk(
  "procedure/sign",
  async (objValues: ProcedureSignDocValues) => await SalAjxSignProcedureDoc(objValues),
);

export const PublicProcedureDocThunk = createAsyncThunk(
  "procedure/public",
  async (objValues: ProcedurePublicDocValues) => await SalAjxPublicProcedureDoc(objValues),
);

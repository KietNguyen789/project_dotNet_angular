// Store/Procedure/Aecm_ProcedureSlice.ts
import { createSlice } from "@reduxjs/toolkit";
import type { PayloadAction } from "@reduxjs/toolkit";
import { mergeProcedureDocs } from "~/Models/Procedure/Aecm_Procedure";
import type {
  ProcedureDocContent,
  ProcedureDocDto,
  ProcedureMessage,
  ProcedureState,
} from "~/Models/Procedure/Aecm_Procedure";
import {
  GetProcedureDocListThunk,
  PublicProcedureDocThunk,
  SaveProcedureDocThunk,
  SignProcedureDocThunk,
} from "./Aecc_ProcedureThunk";

const initialState: ProcedureState = {
  arrDocs: [],
  strStatus: "idle",
  strBusyDocId: null,
  objMessage: null,
};

function replaceDoc(s: ProcedureState, objDoc: ProcedureDocDto) {
  const intIndex = s.arrDocs.findIndex((objItem) => objItem.strDocId === objDoc.strDocId);
  if (intIndex >= 0) s.arrDocs[intIndex] = objDoc;
  else s.arrDocs.unshift(objDoc);
}

const objSlice = createSlice({
  name: "procedure",
  initialState,
  reducers: {
    docCreated: (s, a: PayloadAction<ProcedureDocDto>) => {
      s.arrDocs.unshift(a.payload);
      s.objMessage = null;
    },
    docContentChanged: (
      s,
      a: PayloadAction<{ strDocId: string; objContent: ProcedureDocContent }>,
    ) => {
      const objDoc = s.arrDocs.find((objItem) => objItem.strDocId === a.payload.strDocId);
      if (!objDoc) return;
      Object.assign(objDoc, a.payload.objContent, {
        bolDirty: true,
        strUpdatedAt: new Date().toISOString(),
      });
    },
    messageShown: (s, a: PayloadAction<ProcedureMessage>) => {
      s.objMessage = a.payload;
    },
    messageCleared: (s) => {
      s.objMessage = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(GetProcedureDocListThunk.pending, (s) => {
        s.strStatus = "loading";
      })
      .addCase(GetProcedureDocListThunk.fulfilled, (s, a) => {
        s.strStatus = "idle";
        s.arrDocs = mergeProcedureDocs(s.arrDocs, a.payload);
      })
      .addCase(GetProcedureDocListThunk.rejected, (s, a) => {
        if (a.meta.aborted) return;
        s.strStatus = "failed";
        s.objMessage = { strType: "error", strLabelKey: "RTXT_ERR_LOAD", arrArgs: [] };
      })
      .addCase(SaveProcedureDocThunk.pending, (s, a) => {
        s.strBusyDocId = a.meta.arg.strDocId;
      })
      .addCase(SaveProcedureDocThunk.fulfilled, (s, a) => {
        s.strBusyDocId = null;
        replaceDoc(s, a.payload);
        s.objMessage = {
          strType: "notice",
          strLabelKey: "RTXT_NOTICE_SAVED",
          arrArgs: [a.payload.strDocName],
        };
      })
      .addCase(SaveProcedureDocThunk.rejected, (s) => {
        s.strBusyDocId = null;
        s.objMessage = { strType: "error", strLabelKey: "RTXT_ERR_SAVE", arrArgs: [] };
      })
      .addCase(SignProcedureDocThunk.pending, (s, a) => {
        s.strBusyDocId = a.meta.arg.strDocId;
      })
      .addCase(SignProcedureDocThunk.fulfilled, (s, a) => {
        s.strBusyDocId = null;
        replaceDoc(s, a.payload);
        s.objMessage = {
          strType: "notice",
          strLabelKey: "RTXT_NOTICE_SIGNED",
          arrArgs: [a.payload.strDocName],
        };
      })
      .addCase(SignProcedureDocThunk.rejected, (s) => {
        s.strBusyDocId = null;
        s.objMessage = { strType: "error", strLabelKey: "RTXT_ERR_SIGN", arrArgs: [] };
      })
      .addCase(PublicProcedureDocThunk.pending, (s, a) => {
        s.strBusyDocId = a.meta.arg.strDocId;
      })
      .addCase(PublicProcedureDocThunk.fulfilled, (s, a) => {
        s.strBusyDocId = null;
        replaceDoc(s, a.payload);
        s.objMessage = {
          strType: "notice",
          strLabelKey: "RTXT_NOTICE_PUBLISHED",
          arrArgs: [a.payload.strDocName],
        };
      })
      .addCase(PublicProcedureDocThunk.rejected, (s) => {
        s.strBusyDocId = null;
        s.objMessage = { strType: "error", strLabelKey: "RTXT_ERR_PUBLIC", arrArgs: [] };
      });
  },
});

export const { docCreated, docContentChanged, messageShown, messageCleared } =
  objSlice.actions;
export default objSlice.reducer;

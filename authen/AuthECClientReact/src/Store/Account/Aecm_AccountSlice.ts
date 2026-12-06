// Store/Account/Aecm_AccountSlice.ts
import { createSlice } from "@reduxjs/toolkit";
import type { AccountState } from "~/Models/Account/Aecm_Account";
import { GetAccountListThunk, GetAccountThunk } from "./Aecc_AccountThunk";

const initialState: AccountState = {
  objAccount: null,
  arrAccountRows: [],
  intTotalRows: 0,
  strStatus: "idle",
  strError: null,
};

const objSlice = createSlice({
  name: "account",
  initialState,
  reducers: {
    cleared: (state) => {
      state.objAccount = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(GetAccountThunk.pending, (s) => {
        s.strStatus = "loading";
      })
      .addCase(GetAccountThunk.fulfilled, (s, a) => {
        s.strStatus = "idle";
        s.objAccount = a.payload;
      })
      .addCase(GetAccountThunk.rejected, (s, a) => {
        s.strStatus = "failed";
        s.strError = a.error.message ?? "Lỗi";
      })
      .addCase(GetAccountListThunk.pending, (s) => {
        s.strStatus = "loading";
      })
      .addCase(GetAccountListThunk.fulfilled, (s, a) => {
        s.strStatus = "idle";
        s.arrAccountRows = a.payload.data;
        s.intTotalRows = a.payload.total;
      })
      .addCase(GetAccountListThunk.rejected, (s, a) => {
        if (a.meta.aborted) return;
        s.strStatus = "failed";
        s.strError = a.error.message ?? "Lỗi";
      });
  },
});

export const { cleared } = objSlice.actions;
export default objSlice.reducer;

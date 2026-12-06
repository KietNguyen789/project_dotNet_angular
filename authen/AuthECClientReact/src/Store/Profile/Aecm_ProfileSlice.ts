import { createSlice } from "@reduxjs/toolkit";
import type { ProfileState } from "~/Models/Profile/Aecm_Profile";
import {
  GetPositionOptionsThunk,
  GetProfileThunk,
  UpdateProfileThunk,
} from "./Aecc_ProfileThunk";

const initialState: ProfileState = {
  objProfile: null,
  arrPositionOptions: [],
  strStatus: "idle",
  strError: null,
  bolSaving: false,
};

const objSlice = createSlice({
  name: "profile",
  initialState,
  reducers: {},
  extraReducers: (objBuilder) => {
    objBuilder
      .addCase(GetProfileThunk.pending, (objState) => {
        objState.strStatus = "loading";
        objState.strError = null;
      })
      .addCase(GetProfileThunk.fulfilled, (objState, objAction) => {
        objState.strStatus = "idle";
        objState.objProfile = objAction.payload;
      })
      .addCase(GetProfileThunk.rejected, (objState, objAction) => {
        if (objAction.meta.aborted) return;
        objState.strStatus = "failed";
        objState.strError = objAction.error.message ?? "Lỗi";
      })
      .addCase(GetPositionOptionsThunk.pending, (objState) => {
        objState.strStatus = "loading";
        objState.strError = null;
      })
      .addCase(GetPositionOptionsThunk.fulfilled, (objState, objAction) => {
        objState.strStatus = "idle";
        objState.arrPositionOptions = objAction.payload;
      })
      .addCase(GetPositionOptionsThunk.rejected, (objState, objAction) => {
        if (objAction.meta.aborted) return;
        objState.strStatus = "failed";
        objState.strError = objAction.error.message ?? "Lỗi";
      })
      .addCase(UpdateProfileThunk.pending, (objState) => {
        objState.bolSaving = true;
        objState.strError = null;
      })
      .addCase(UpdateProfileThunk.fulfilled, (objState, objAction) => {
        objState.bolSaving = false;
        objState.objProfile = objAction.payload;
      })
      .addCase(UpdateProfileThunk.rejected, (objState, objAction) => {
        if (objAction.meta.aborted) return;
        objState.bolSaving = false;
        objState.strError = objAction.error.message ?? "Lỗi";
      });
  },
});

export default objSlice.reducer;

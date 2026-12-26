import { createSlice } from "@reduxjs/toolkit";
import type { PermissionState } from "~/Models/Permission/Aecm_Permission";
import { GetMyPermissionsThunk } from "./Aecc_PermissionThunk";

const initialState: PermissionState = { arrPermissions: [], strStatus: "idle" };

const objSlice = createSlice({
  name: "permission",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(GetMyPermissionsThunk.pending, (s) => {
        s.strStatus = "loading";
      })
      .addCase(GetMyPermissionsThunk.fulfilled, (s, a) => {
        s.strStatus = "ready";
        s.arrPermissions = a.payload;
      })
      .addCase(GetMyPermissionsThunk.rejected, (s, a) => {
        if (a.meta.aborted) return;
        s.strStatus = "failed";
        s.arrPermissions = [];
      });
  },
});

export default objSlice.reducer;

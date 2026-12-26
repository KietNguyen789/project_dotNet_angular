// Store/Auth/Aecm_AuthSlice.ts
import { createSlice } from "@reduxjs/toolkit";
import type { PayloadAction } from "@reduxjs/toolkit";
import type { AuthState, AuthTokenResult } from "~/Models/Auth/Aecm_Auth";
import { SignInThunk, SignUpThunk } from "./Aecc_AuthThunk";
import {
  SalClearSession,
  SalGetStoredSession,
  SalSaveSession,
} from "~/Gadgets/Aceg_AuthStorage";

const objStored = SalGetStoredSession();

const initialState: AuthState = {
  objUser: objStored?.user ?? null,
  strAccessToken: objStored?.accessToken ?? null,
  strRefreshToken: objStored?.refreshToken ?? null,
  strStatus: "idle",
  strError: null,
  strNotice: null,
};

const objSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    messageCleared: (state) => {
      state.strError = null;
      state.strNotice = null;
    },
    sessionRefreshed: (state, objAction: PayloadAction<AuthTokenResult>) => {
      state.objUser = objAction.payload.user;
      state.strAccessToken = objAction.payload.accessToken;
      state.strRefreshToken = objAction.payload.refreshToken;
      localStorage.setItem("token", objAction.payload.accessToken);
      SalSaveSession(objAction.payload);
    },
    signedOut: (state) => {
      state.objUser = null;
      state.strAccessToken = null;
      state.strRefreshToken = null;
      localStorage.removeItem("token");
      SalClearSession();
      window.location.assign("/auth");
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(SignInThunk.pending, (s) => {
        s.strStatus = "loading";
        s.strError = null;
        s.strNotice = null;
      })
      .addCase(SignInThunk.fulfilled, (s, a) => {
        s.strStatus = "idle";
        s.objUser = a.payload.user;
        s.strAccessToken = a.payload.accessToken;
        s.strRefreshToken = a.payload.refreshToken;
      })
      .addCase(SignInThunk.rejected, (s, a) => {
        if (a.meta.aborted) return;
        s.strStatus = "failed";
        s.strError = a.error.message ?? "Sign in failed";
      })
      .addCase(SignUpThunk.pending, (s) => {
        s.strStatus = "loading";
        s.strError = null;
        s.strNotice = null;
      })
      .addCase(SignUpThunk.fulfilled, (s, a) => {
        s.strStatus = "idle";
        s.strNotice = a.payload.message;
      })
      .addCase(SignUpThunk.rejected, (s, a) => {
        if (a.meta.aborted) return;
        s.strStatus = "failed";
        s.strError = a.error.message ?? "Sign up failed";
      });
  },
});

export const { messageCleared, sessionRefreshed, signedOut } = objSlice.actions;
export default objSlice.reducer;

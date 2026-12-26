// Store/Auth/Aecc_AuthThunk.ts
import { createAsyncThunk } from "@reduxjs/toolkit";
import {
  check_token_expired,
  SalAjxSignIn,
  SalAjxSignUp,
} from "~/Controller/Auth/Aecc_Auth";
import { SalSaveSession } from "~/Gadgets/Aceg_AuthStorage";
import type { SignInValues, SignUpValues } from "~/Models/Auth/Aecm_Auth";

export const SignInThunk = createAsyncThunk(
  "auth/signIn",
  async (objValues: SignInValues) => {
    const objRes = await SalAjxSignIn(objValues);
    localStorage.setItem("token", objRes.accessToken);
    SalSaveSession(objRes);
    return objRes;
  },
);

export const SignUpThunk = createAsyncThunk(
  "auth/signUp",
  async (objValues: SignUpValues) => await SalAjxSignUp(objValues),
);

export const CheckTokenExpiredThunk = createAsyncThunk(
  "auth/signUp",
  async (token: string | undefined | null) => await check_token_expired(token),
);

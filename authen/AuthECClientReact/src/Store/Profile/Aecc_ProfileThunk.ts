import { createAsyncThunk } from "@reduxjs/toolkit";
import {
  SalAjxGetPositionOptions,
  SalAjxGetProfile,
  SalAjxUpdateProfile,
} from "~/Controller/Profile/Aecc_Profile";
import type { ProfileFormValues } from "~/Models/Profile/Aecm_Profile";

export const GetProfileThunk = createAsyncThunk(
  "profile/get",
  async () => await SalAjxGetProfile(),
);

export const GetPositionOptionsThunk = createAsyncThunk(
  "profile/getPositionOptions",
  async () => await SalAjxGetPositionOptions(),
);

export const UpdateProfileThunk = createAsyncThunk(
  "profile/update",
  async (objValues: ProfileFormValues) => await SalAjxUpdateProfile(objValues),
);

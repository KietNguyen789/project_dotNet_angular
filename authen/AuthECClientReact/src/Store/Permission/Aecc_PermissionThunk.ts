import { createAsyncThunk } from "@reduxjs/toolkit";
import { SalAjxGetMyPermissions } from "~/Controller/Permission/Aecc_Permission";

export const GetMyPermissionsThunk = createAsyncThunk(
  "permission/getMine",
  async () => await SalAjxGetMyPermissions(),
);

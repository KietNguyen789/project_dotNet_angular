// Store/Account/Aecc_AccountThunk.ts
import { createAsyncThunk } from "@reduxjs/toolkit";
import {
  SalAjxGetAccount,
  SalAjxGetAccountList,
} from "~/Controller/Account/Aecc_Account";

export const GetAccountListThunk = createAsyncThunk(
  "account/getList",
  async (objParams: {
    search: string | undefined;
    page: number;
    pageSize: number;
  }) =>
    await SalAjxGetAccountList(
      objParams.search,
      objParams.page,
      objParams.pageSize,
    ),
);

export const GetAccountThunk = createAsyncThunk(
  "account/getOneAccount",
  async (email: string) => await SalAjxGetAccount(email),
);

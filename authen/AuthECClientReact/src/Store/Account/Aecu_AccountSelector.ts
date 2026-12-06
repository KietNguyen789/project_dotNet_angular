// Store/Account/Aecu_AccountSelector.ts
import { createSelector } from "@reduxjs/toolkit";
import type { RootState } from "~/Gadgets/Aecg_Store";

const selectAccountState = (s: RootState) => s.account;

export const selectAccount = createSelector(
  selectAccountState,
  (accountState) => accountState.objAccount,
);
export const selectDisplayName = createSelector(selectAccount, (acc) =>
  acc ? `${acc.userName} <${acc.email}>` : "",
);

export const selectAccountRows = createSelector(
  selectAccountState,
  (accountState) => accountState.arrAccountRows,
);
export const selectAccountTotalRows = createSelector(
  selectAccountState,
  (accountState) => accountState.intTotalRows,
);

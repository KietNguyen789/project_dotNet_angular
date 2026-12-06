// Store/Auth/Aecu_AuthSelector.ts
import { createSelector } from "@reduxjs/toolkit";
import type { RootState } from "~/Gadgets/Aecg_Store";

const selectAuthState = (s: RootState) => s.auth;

export const selectAuthUser = createSelector(
  selectAuthState,
  (authState) => authState.objUser,
);
export const selectAuthLoading = createSelector(
  selectAuthState,
  (authState) => authState.strStatus === "loading",
);
export const selectAuthError = createSelector(
  selectAuthState,
  (authState) => authState.strError,
);
export const selectAuthNotice = createSelector(
  selectAuthState,
  (authState) => authState.strNotice,
);

export const selectAuthToken = createSelector(selectAuthState, (authState) => {
  const localToken = localStorage.getItem("token");
  return authState.strAccessToken ?? localToken;
});

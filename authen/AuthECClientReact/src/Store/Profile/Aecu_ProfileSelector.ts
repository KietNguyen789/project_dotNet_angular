import { createSelector } from "@reduxjs/toolkit";
import type { RootState } from "~/Gadgets/Aecg_Store";

const selectProfileState = (objState: RootState) => objState.profile;

export const selectProfile = createSelector(
  selectProfileState,
  (objProfileState) => objProfileState.objProfile,
);

export const selectPositionOptions = createSelector(
  selectProfileState,
  (objProfileState) => objProfileState.arrPositionOptions,
);

export const selectProfileStatus = createSelector(
  selectProfileState,
  (objProfileState) => objProfileState.strStatus,
);

export const selectProfileError = createSelector(
  selectProfileState,
  (objProfileState) => objProfileState.strError,
);

export const selectProfileSaving = createSelector(
  selectProfileState,
  (objProfileState) => objProfileState.bolSaving,
);

// Store/Aecc_RootReducer.ts
import { combineReducers } from "@reduxjs/toolkit";
import accountReducer from "./Account/Aecm_AccountSlice";
import profileReducer from "./Profile/Aecm_ProfileSlice";
import authReducer from "./Auth/Aecm_AuthSlice";
import procedureReducer from "./Procedure/Aecm_ProcedureSlice";

export const objRootReducer = combineReducers({
  auth: authReducer,
  account: accountReducer,
  profile: profileReducer,
  procedure: procedureReducer,
});

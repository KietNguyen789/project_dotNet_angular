// Gadgets/Aecg_Store.ts
import { configureStore } from "@reduxjs/toolkit";
import { useDispatch, useSelector } from "react-redux";
import { objRootReducer } from "~/Store/Aecc_RootReducer";

export const objStore = configureStore({ reducer: objRootReducer });

export type RootState = ReturnType<typeof objStore.getState>;
export type AppDispatch = typeof objStore.dispatch;

export const useAppDispatch = useDispatch.withTypes<AppDispatch>();
export const useAppSelector = useSelector.withTypes<RootState>();

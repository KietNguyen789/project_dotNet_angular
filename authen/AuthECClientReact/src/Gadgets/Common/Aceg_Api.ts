const BASE_URL = import.meta.env.VITE_API_BASE_URL;
import { selectAuthToken } from "~/Store/Auth/Aecu_AuthSelector";
import { objStore } from "~/Gadgets/Aecg_Store";
import { signedOut } from "~/Store/Auth/Aecm_AuthSlice";

export async function http<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const strToken = selectAuthToken(objStore.getState());

  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(strToken ? { Authorization: `Bearer ${strToken}` } : {}),
      ...options.headers,
    },
  });
  if (res.status === 401) {
    objStore.dispatch(signedOut());
  }

  if (!res.ok) throw new Error(`HTTP ${res.status}`);

  return res.json();
}

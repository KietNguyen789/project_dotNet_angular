// Empty = the API runs on the address that serves this page.
const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "";
import { selectAuthToken } from "~/Store/Auth/Aecu_AuthSelector";
import { objStore } from "~/Gadgets/Aecg_Store";
import { signedOut, sessionRefreshed } from "~/Store/Auth/Aecm_AuthSlice";
import type { AuthTokenResult } from "~/Models/Auth/Aecm_Auth";

// One refresh at a time: requests that fail together wait for the same new token.
let objRefreshing: Promise<boolean> | null = null;

async function refreshSession(): Promise<boolean> {
  const strRefreshToken = objStore.getState().auth.strRefreshToken;
  if (!strRefreshToken) return false;
  try {
    const res = await fetch(`${BASE_URL}/sys_user.ctr/refresh_token`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken: strRefreshToken }),
    });
    if (!res.ok) return false;
    objStore.dispatch(sessionRefreshed((await res.json()) as AuthTokenResult));
    return true;
  } catch {
    return false;
  }
}

async function send(path: string, options: RequestInit): Promise<Response> {
  const strToken = selectAuthToken(objStore.getState());
  return await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(strToken ? { Authorization: `Bearer ${strToken}` } : {}),
      ...options.headers,
    },
  });
}

// The server explains most errors with { message }. The status stays in the text
// because some pages look for it.
async function readError(res: Response): Promise<string> {
  const objBody = await res.json().catch(() => null);
  const strMessage = typeof objBody?.message === "string" ? objBody.message : "";
  return strMessage ? `${strMessage} (HTTP ${res.status})` : `HTTP ${res.status}`;
}

// Sends the request; when the access token has expired, renews it once and tries again.
export async function httpResponse(
  path: string,
  options: RequestInit = {},
): Promise<Response> {
  let res = await send(path, options);
  if (res.status === 401) {
    objRefreshing ??= refreshSession().finally(() => {
      objRefreshing = null;
    });
    if (await objRefreshing) res = await send(path, options);
    if (res.status === 401) objStore.dispatch(signedOut());
  }
  if (!res.ok) throw new Error(await readError(res));
  return res;
}

export async function http<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  return (await httpResponse(path, options)).json();
}

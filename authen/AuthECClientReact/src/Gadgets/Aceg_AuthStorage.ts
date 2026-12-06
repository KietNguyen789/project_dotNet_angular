import type { AuthTokenResult } from "~/Models/Auth/Aecm_Auth";

const STR_STORAGE_KEY = "aec_auth_session";

export function SalGetStoredSession(): AuthTokenResult | null {
  try {
    const strRaw = localStorage.getItem(STR_STORAGE_KEY);
    return strRaw ? (JSON.parse(strRaw) as AuthTokenResult) : null;
  } catch {
    return null;
  }
}

export function SalSaveSession(objSession: AuthTokenResult): void {
  localStorage.setItem(STR_STORAGE_KEY, JSON.stringify(objSession));
}

export function SalClearSession(): void {
  localStorage.removeItem(STR_STORAGE_KEY);
}

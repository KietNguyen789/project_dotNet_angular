// Controller/Auth/Aecc_Auth.ts
import type {
  AuthMessageResult,
  AuthTokenResult,
  SignInValues,
  SignUpValues,
} from "~/Models/Auth/Aecm_Auth";
import { http } from "~/Gadgets/Common/Aceg_Api";

async function SalAjxPostAuth<T>(
  strAction: string,
  objBody: object,
): Promise<T> {
  const objResult = http<T>(`/sys_user.ctr/${strAction}`, {
    method: "POST",
    body: JSON.stringify(objBody),
  }).then((res) => {
    return res;
  });

  return objResult as T;
}

export async function SalAjxSignIn(
  objValues: SignInValues,
): Promise<AuthTokenResult> {
  return await SalAjxPostAuth<AuthTokenResult>("Authenticate", {
    email: objValues.email.trim(),
    password: objValues.password,
  });
}

export async function check_token_expired(
  token: string | undefined | null,
): Promise<AuthTokenResult> {
  return await SalAjxPostAuth<AuthTokenResult>("is_token_expired", { token });
}

export async function SalAjxSignUp(
  objValues: SignUpValues,
): Promise<AuthMessageResult> {
  return await SalAjxPostAuth<AuthMessageResult>("sign_up", {
    fullName: objValues.fullName.trim(),
    email: objValues.email.trim(),
    password: objValues.password,
  });
}

export async function SalAjxSignOut(
  strRefreshToken: string,
): Promise<AuthMessageResult> {
  return await SalAjxPostAuth<AuthMessageResult>("logout", {
    refreshToken: strRefreshToken,
  });
}

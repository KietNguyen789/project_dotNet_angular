// Models/Auth/Aecm_Auth.ts
export type AuthMode = "signIn" | "signUp";

export interface SignInValues {
  email: string;
  password: string;
}

export interface SignUpValues {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
}

export type SignInErrors = Partial<Record<keyof SignInValues, string>>;
export type SignUpErrors = Partial<Record<keyof SignUpValues, string>>;

// Mirrors authen.system.data UserDto / TokenResponseDto
export interface AuthUserDto {
  id: string;
  username: string;
  fullName: string | null;
  email: string | null;
  gender: number;
  role: string;
  isActive: boolean;
}

export interface AuthTokenResult {
  accessToken: string;
  refreshToken: string;
  user: AuthUserDto;
}

export interface AuthMessageResult {
  message: string;
}

export interface AuthState {
  objUser: AuthUserDto | null;
  strAccessToken: string | null;
  strRefreshToken: string | null;
  strStatus: "idle" | "loading" | "failed";
  strError: string | null;
  strNotice: string | null;
}

const STR_EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const INT_MIN_PASSWORD_LENGTH = 6;

export function validateSignIn(objValues: SignInValues): SignInErrors {
  const objErrors: SignInErrors = {};
  if (!STR_EMAIL_PATTERN.test(objValues.email.trim())) {
    objErrors.email = "Please enter a valid email";
  }
  if (objValues.password.length === 0) {
    objErrors.password = "Password is required";
  }
  return objErrors;
}

export function validateSignUp(objValues: SignUpValues): SignUpErrors {
  const objErrors: SignUpErrors = {};
  if (objValues.fullName.trim().length === 0) {
    objErrors.fullName = "Full name is required";
  }
  if (!STR_EMAIL_PATTERN.test(objValues.email.trim())) {
    objErrors.email = "Please enter a valid email";
  }
  if (objValues.password.length < INT_MIN_PASSWORD_LENGTH) {
    objErrors.password = `Password must be at least ${INT_MIN_PASSWORD_LENGTH} characters`;
  }
  if (objValues.confirmPassword !== objValues.password) {
    objErrors.confirmPassword = "Passwords do not match";
  }
  return objErrors;
}

import { type AccountDto } from "../Account/Aecm_Account";

export type ProfileDto = AccountDto;

export interface ProfilePositionOption {
  strValue: string;
  strLabel: string;
}

// Values edited in the profile form. date_of_birth is a "yyyy-MM-dd" string
// (what <input type="date"> uses); password is only sent when the user typed one.
export interface ProfileFormValues {
  db: AccountDto;
  date_of_birth: string;
}

export interface ProfileState {
  objProfile: ProfileDto | null;
  arrPositionOptions: ProfilePositionOption[];
  strStatus: "idle" | "loading" | "failed";
  strError: string | null;
  bolSaving: boolean;
}

export const STR_EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const INT_MIN_PASSWORD_LENGTH = 6;

export type ProfileFormErrors = Partial<Record<keyof AccountDto, string>>;

function formatDateForInput(
  objDateOfBirth: Date | string | null | undefined,
): string {
  if (!objDateOfBirth) return "";
  const strDate =
    typeof objDateOfBirth === "string"
      ? objDateOfBirth.substring(0, 10)
      : objDateOfBirth.toISOString().substring(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(strDate) ? strDate : "";
}

// Build the form's initial values from an account/profile record coming from the API.
export function buildProfileFormValues(
  objProfile: ProfileDto,
): ProfileFormValues {
  return {
    db: {
      id: objProfile.id,
      email: objProfile.email ?? "",
      password: "",
      phone_number: objProfile.phone_number ?? "",
      fullName: objProfile.fullName ?? "",
      gender: objProfile.gender ?? 0,
      role: objProfile.role ?? "User",
      Info: objProfile.Info ?? "",
      isActive: objProfile.isActive,
      userName: objProfile.userName ?? "",
      date_of_birth: objProfile.date_of_birth,
    },
    date_of_birth: formatDateForInput(objProfile.date_of_birth),
  };
}

export function validateProfile(
  objValues: ProfileFormValues,
): ProfileFormErrors {
  const objErrors: ProfileFormErrors = {};
  const objDb = objValues.db;
  if (!STR_EMAIL_PATTERN.test(objDb.email.trim())) {
    objErrors.email = "Please enter a valid email";
  }
  if (
    objDb.password.length > 0 &&
    objDb.password.length < INT_MIN_PASSWORD_LENGTH
  ) {
    objErrors.password = `Password must be at least ${INT_MIN_PASSWORD_LENGTH} characters`;
  }
  if (
    objDb.phone_number &&
    !/^[0-9+\-\s()]{6,20}$/.test(objDb.phone_number)
  ) {
    objErrors.phone_number = "Please enter a valid phone number";
  }
  return objErrors;
}

import type {
  ProfileDto,
  ProfileFormValues,
  ProfilePositionOption,
} from "~/Models/Profile/Aecm_Profile";
import { http } from "~/Gadgets/Common/Aceg_Api";

// Roles supported by the backend (update_profile / update_role accept only these).
const arrPositionOptions: ProfilePositionOption[] = [
  { strValue: "User", strLabel: "User" },
  { strValue: "Admin", strLabel: "Admin" },
];

// Current logged-in user.
export async function SalAjxGetProfile(): Promise<ProfileDto> {
  return await http<ProfileDto>("/sys_user.ctr/Profile");
}

export async function SalAjxGetPositionOptions(): Promise<
  ProfilePositionOption[]
> {
  return arrPositionOptions.map((objOption) => ({ ...objOption }));
}

export async function SalAjxUpdateProfile(
  objValues: ProfileFormValues,
): Promise<ProfileDto> {
  const objDb = objValues.db;
  return await http<ProfileDto>("/sys_user.ctr/update_profile", {
    method: "PUT",
    body: JSON.stringify({
      db: {
        ...objDb,
        email: objDb.email.trim(),
        phone_number: objDb.phone_number.trim(),
        fullName: objDb.fullName.trim(),
      },
      date_of_birth: objValues.date_of_birth || null,
    }),
  });
}

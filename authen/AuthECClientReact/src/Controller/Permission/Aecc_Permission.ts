import { http } from "~/Gadgets/Common/Aceg_Api";
import type {
  PermissionMatrixDto,
  PermissionName,
} from "~/Models/Permission/Aecm_Permission";

export async function SalAjxGetMyPermissions(): Promise<PermissionName[]> {
  return await http<PermissionName[]>("/sys_permission.ctr/get_my_permissions");
}

export async function SalAjxGetPermissionMatrix(): Promise<PermissionMatrixDto> {
  return await http<PermissionMatrixDto>("/sys_permission.ctr/get_matrix");
}

export async function SalAjxCreateRole(
  strRole: string,
  arrPermissions: PermissionName[],
): Promise<void> {
  await http("/sys_permission.ctr/create_role", {
    method: "POST",
    body: JSON.stringify({ strRole, arrPermissions }),
  });
}

export async function SalAjxSaveRolePermissions(
  strRole: string,
  arrPermissions: PermissionName[],
): Promise<void> {
  await http("/sys_permission.ctr/update_role_permissions", {
    method: "PUT",
    body: JSON.stringify({ strRole, arrPermissions }),
  });
}

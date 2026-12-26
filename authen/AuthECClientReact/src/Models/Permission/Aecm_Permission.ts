// Mirrors authen.common.Security.Permissions.
export type PermissionName =
  | "report.view"
  | "user.export"
  | "user.import"
  | "audit.view"
  | "permission.manage"
  | "ai.use";

export interface RolePermissionDto {
  strRole: string;
  // The Admin role always holds every permission and cannot be changed.
  bolLocked: boolean;
  arrPermissions: PermissionName[];
}

export interface PermissionMatrixDto {
  arrPermissions: PermissionName[];
  arrRoles: RolePermissionDto[];
}

export interface PermissionState {
  arrPermissions: PermissionName[];
  strStatus: "idle" | "loading" | "ready" | "failed";
}

export function togglePermission(
  arrPermissions: PermissionName[],
  strPermission: PermissionName,
): PermissionName[] {
  return arrPermissions.includes(strPermission)
    ? arrPermissions.filter((strItem) => strItem !== strPermission)
    : [...arrPermissions, strPermission];
}

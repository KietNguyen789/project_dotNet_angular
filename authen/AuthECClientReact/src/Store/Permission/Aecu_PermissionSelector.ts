import type { RootState } from "~/Gadgets/Aecg_Store";
import type { PermissionName } from "~/Models/Permission/Aecm_Permission";

export const selectPermissions = (s: RootState) => s.permission.arrPermissions;

export const selectPermissionsLoading = (s: RootState) =>
  s.permission.strStatus === "idle" || s.permission.strStatus === "loading";

export const selectHasPermission =
  (strPermission: PermissionName) => (s: RootState) =>
    s.permission.arrPermissions.includes(strPermission);

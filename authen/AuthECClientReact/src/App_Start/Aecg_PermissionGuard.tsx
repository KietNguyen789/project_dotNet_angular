import { Navigate, Outlet } from "react-router-dom";
import { useAppSelector } from "~/Gadgets/Aecg_Store";
import type { PermissionName } from "~/Models/Permission/Aecm_Permission";
import {
  selectHasPermission,
  selectPermissionsLoading,
} from "~/Store/Permission/Aecu_PermissionSelector";

// Hides a page the user may not open. The server checks every request again.
export function Aecg_RequirePermission({
  strPermission,
}: {
  strPermission: PermissionName;
}) {
  const bolLoading = useAppSelector(selectPermissionsLoading);
  const bolAllowed = useAppSelector(selectHasPermission(strPermission));
  if (bolLoading) return null;
  return bolAllowed ? <Outlet /> : <Navigate to="/" replace />;
}

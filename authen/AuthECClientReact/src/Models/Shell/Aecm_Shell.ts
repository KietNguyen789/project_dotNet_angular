import type { PermissionName } from "~/Models/Permission/Aecm_Permission";

export interface ShellMenuItem {
  strPath: string;
  strTitleKey: string;
  // SVG path data, drawn on a 24x24 grid.
  strIcon: string;
  // No permission = every signed-in user.
  strPermission?: PermissionName;
}

export const arrShellMenu: ShellMenuItem[] = [
  { strPath: "/", strTitleKey: "RTXT_MENU_HOME", strIcon: "M3 11l9-8 9 8M5 9.5V21h5v-6h4v6h5V9.5" },
  { strPath: "/dashboard", strTitleKey: "RTXT_MENU_DASHBOARD", strIcon: "M4 20V10M10 20V4M16 20v-7M21 20H3", strPermission: "report.view" },
  { strPath: "/procedure", strTitleKey: "RTXT_MENU_PROCEDURE", strIcon: "M6 3h8l5 5v13H6zM14 3v5h5M9 13h7M9 17h5" },
  { strPath: "/assistant", strTitleKey: "RTXT_MENU_ASSISTANT", strIcon: "M4 5h16v11H9l-5 4zM8.500 10.500h.01M12 10.500h.01M15.500 10.500h.01", strPermission: "ai.use" },
  { strPath: "/admin", strTitleKey: "RTXT_MENU_USERS", strIcon: "M9 11a4 4 0 100-8 4 4 0 000 8zM2 21c0-4 3-6 7-6s7 2 7 6M17 11a3.500 3.500 0 000-7M22 21c0-3-1.500-5-4-5.700" },
  { strPath: "/permission", strTitleKey: "RTXT_MENU_PERMISSION", strIcon: "M6 11h12v10H6zM8.500 11V7a3.500 3.500 0 017 0v4M12 15v2", strPermission: "permission.manage" },
  { strPath: "/audit", strTitleKey: "RTXT_MENU_AUDIT", strIcon: "M12 7v5l3 2M12 21a9 9 0 100-18 9 9 0 000 18z", strPermission: "audit.view" },
];

export function filterMenu(arrPermissions: PermissionName[]): ShellMenuItem[] {
  return arrShellMenu.filter(
    (objItem) =>
      !objItem.strPermission || arrPermissions.includes(objItem.strPermission),
  );
}

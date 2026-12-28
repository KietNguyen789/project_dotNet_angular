import type { PermissionName } from "~/Models/Permission/Aecm_Permission";

export interface ShellMenuItem {
  strPath: string;
  strTitleKey: string;
  // SVG path data, drawn on a 24x24 grid.
  strIcon: string;
  // No permission = every signed-in user.
  strPermission?: PermissionName;
  // Not part of the storefront, so customers do not see it.
  bolBackOffice?: boolean;
}

export const STR_CUSTOMER_ROLE = "Customer";

export const arrShellMenu: ShellMenuItem[] = [
  { strPath: "/", strTitleKey: "RTXT_MENU_HOME", strIcon: "M3 11l9-8 9 8M5 9.5V21h5v-6h4v6h5V9.5", bolBackOffice: true },
  { strPath: "/shop", strTitleKey: "RTXT_MENU_SHOP", strIcon: "M5 8h14l1 13H4zM8.500 8V7a3.500 3.500 0 017 0v1", strPermission: "product.view" },
  { strPath: "/orders", strTitleKey: "RTXT_MENU_ORDERS", strIcon: "M5 3h14v18l-3-2-2 2-2-2-2 2-2-2-3 2zM9 8h6M9 12h6", strPermission: "order.create" },
  { strPath: "/products", strTitleKey: "RTXT_MENU_PRODUCTS", strIcon: "M12 3l8 4.500v9L12 21l-8-4.500v-9zM4 7.500l8 4.500 8-4.500M12 12v9", strPermission: "product.manage" },
  { strPath: "/dashboard", strTitleKey: "RTXT_MENU_DASHBOARD", strIcon: "M4 20V10M10 20V4M16 20v-7M21 20H3", strPermission: "report.view" },
  { strPath: "/procedure", strTitleKey: "RTXT_MENU_PROCEDURE", strIcon: "M6 3h8l5 5v13H6zM14 3v5h5M9 13h7M9 17h5", bolBackOffice: true },
  { strPath: "/assistant", strTitleKey: "RTXT_MENU_ASSISTANT", strIcon: "M4 5h16v11H9l-5 4zM8.500 10.500h.01M12 10.500h.01M15.500 10.500h.01", strPermission: "ai.use" },
  { strPath: "/admin", strTitleKey: "RTXT_MENU_USERS", strIcon: "M9 11a4 4 0 100-8 4 4 0 000 8zM2 21c0-4 3-6 7-6s7 2 7 6M17 11a3.500 3.500 0 000-7M22 21c0-3-1.500-5-4-5.700", strPermission: "user.view" },
  { strPath: "/permission", strTitleKey: "RTXT_MENU_PERMISSION", strIcon: "M6 11h12v10H6zM8.500 11V7a3.500 3.500 0 017 0v4M12 15v2", strPermission: "permission.manage" },
  { strPath: "/audit", strTitleKey: "RTXT_MENU_AUDIT", strIcon: "M12 7v5l3 2M12 21a9 9 0 100-18 9 9 0 000 18z", strPermission: "audit.view" },
];

export function filterMenu(
  arrPermissions: PermissionName[],
  strRole: string | undefined,
): ShellMenuItem[] {
  return arrShellMenu.filter(
    (objItem) =>
      (!objItem.strPermission || arrPermissions.includes(objItem.strPermission)) &&
      !(objItem.bolBackOffice && strRole === STR_CUSTOMER_ROLE),
  );
}

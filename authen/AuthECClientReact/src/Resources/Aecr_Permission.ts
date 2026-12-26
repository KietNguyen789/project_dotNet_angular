import { SalRegisterLocalLabels } from "~/Gadgets/Aecg_Localization";
import type { ResourceBundle } from "~/Gadgets/Aecg_Localization";

export const STR_PERMISSION_RESOURCE = "Aecr_Permission";

const hshPermissionLabels: ResourceBundle = {
  en: {
    RTXT_PERMISSION_TITLE: "Permissions",
    RTXT_PERMISSION_DESC:
      "Choose what each role may do. A change applies within one minute.",
    RTXT_PERMISSION_COLUMN: "Permission",
    RTXT_PERMISSION_SAVE: "Save",
    RTXT_PERMISSION_SAVED: "Permissions of {0} saved.",
    RTXT_PERMISSION_LOCKED: "Always all",
    RTXT_PERM_REPORT_VIEW: "View the dashboard",
    RTXT_PERM_USER_EXPORT: "Export users",
    RTXT_PERM_USER_IMPORT: "Import users",
    RTXT_PERM_AUDIT_VIEW: "View the audit log",
    RTXT_PERM_PERMISSION_MANAGE: "Change permissions",
    RTXT_PERM_AI_USE: "Use the AI assistant",
  },
  vi: {
    RTXT_PERMISSION_TITLE: "Phân quyền",
    RTXT_PERMISSION_DESC:
      "Chọn quyền cho từng vai trò. Thay đổi có hiệu lực trong vòng một phút.",
    RTXT_PERMISSION_COLUMN: "Quyền",
    RTXT_PERMISSION_SAVE: "Lưu",
    RTXT_PERMISSION_SAVED: "Đã lưu quyền của {0}.",
    RTXT_PERMISSION_LOCKED: "Luôn đủ quyền",
    RTXT_PERM_REPORT_VIEW: "Xem thống kê",
    RTXT_PERM_USER_EXPORT: "Xuất người dùng",
    RTXT_PERM_USER_IMPORT: "Nhập người dùng",
    RTXT_PERM_AUDIT_VIEW: "Xem nhật ký",
    RTXT_PERM_PERMISSION_MANAGE: "Thay đổi phân quyền",
    RTXT_PERM_AI_USE: "Dùng trợ lý AI",
  },
  ja: {
    RTXT_PERMISSION_TITLE: "権限",
    RTXT_PERMISSION_DESC: "役割ごとの権限を選びます。変更は1分以内に反映されます。",
    RTXT_PERMISSION_COLUMN: "権限",
    RTXT_PERMISSION_SAVE: "保存",
    RTXT_PERMISSION_SAVED: "{0}の権限を保存しました。",
    RTXT_PERMISSION_LOCKED: "常にすべて",
    RTXT_PERM_REPORT_VIEW: "ダッシュボードの閲覧",
    RTXT_PERM_USER_EXPORT: "ユーザーの出力",
    RTXT_PERM_USER_IMPORT: "ユーザーの取り込み",
    RTXT_PERM_AUDIT_VIEW: "監査ログの閲覧",
    RTXT_PERM_PERMISSION_MANAGE: "権限の変更",
    RTXT_PERM_AI_USE: "AIアシスタントの利用",
  },
};

SalRegisterLocalLabels(STR_PERMISSION_RESOURCE, hshPermissionLabels);

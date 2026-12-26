import { SalRegisterLocalLabels } from "~/Gadgets/Aecg_Localization";
import type { ResourceBundle } from "~/Gadgets/Aecg_Localization";

export const STR_AUDIT_RESOURCE = "Aecr_Audit";

const hshAuditLabels: ResourceBundle = {
  en: {
    RTXT_AUDIT_TITLE: "Audit log",
    RTXT_AUDIT_DESC: "Sensitive actions and how they ended. Newest first.",
    RTXT_AUDIT_SEARCH: "Search by email or action",
    RTXT_AUDIT_TIME: "Time",
    RTXT_AUDIT_USER: "User",
    RTXT_AUDIT_ACTION: "Action",
    RTXT_AUDIT_RESULT: "Result",
    RTXT_AUDIT_OK: "Done",
    RTXT_AUDIT_FAILED: "Refused",
    RTXT_AUDIT_EMPTY: "No matching actions",
    RTXT_AUDIT_LOADING: "Loading",
  },
  vi: {
    RTXT_AUDIT_TITLE: "Nhật ký",
    RTXT_AUDIT_DESC: "Các thao tác quan trọng và kết quả, mới nhất ở trên.",
    RTXT_AUDIT_SEARCH: "Tìm theo email hoặc thao tác",
    RTXT_AUDIT_TIME: "Thời gian",
    RTXT_AUDIT_USER: "Người dùng",
    RTXT_AUDIT_ACTION: "Thao tác",
    RTXT_AUDIT_RESULT: "Kết quả",
    RTXT_AUDIT_OK: "Thành công",
    RTXT_AUDIT_FAILED: "Bị từ chối",
    RTXT_AUDIT_EMPTY: "Không có thao tác phù hợp",
    RTXT_AUDIT_LOADING: "Đang tải",
  },
  ja: {
    RTXT_AUDIT_TITLE: "監査ログ",
    RTXT_AUDIT_DESC: "重要な操作とその結果（新しい順）。",
    RTXT_AUDIT_SEARCH: "メールまたは操作で検索",
    RTXT_AUDIT_TIME: "日時",
    RTXT_AUDIT_USER: "ユーザー",
    RTXT_AUDIT_ACTION: "操作",
    RTXT_AUDIT_RESULT: "結果",
    RTXT_AUDIT_OK: "成功",
    RTXT_AUDIT_FAILED: "拒否",
    RTXT_AUDIT_EMPTY: "該当する操作はありません",
    RTXT_AUDIT_LOADING: "読み込み中",
  },
};

SalRegisterLocalLabels(STR_AUDIT_RESOURCE, hshAuditLabels);

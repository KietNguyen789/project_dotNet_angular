import { SalRegisterLocalLabels } from "~/Gadgets/Aecg_Localization";
import type { ResourceBundle } from "~/Gadgets/Aecg_Localization";

export const STR_HOME_RESOURCE = "Aecr_Home";

const hshHomeLabels: ResourceBundle = {
  en: {
    RTXT_HOME_TITLE: "Welcome, {0}",
    RTXT_HOME_DESC:
      "DocFlow keeps a document in one place from the first draft to publication, and records every sensitive step.",
    RTXT_HOME_START: "Create a document",
    RTXT_HOME_FEATURES: "What you can do",
    RTXT_HOME_TECH: "How it is built",
    RTXT_STEP_CREATE: "Create",
    RTXT_STEP_CREATE_DESC: "Upload or write a PDF, Word, Excel or image file.",
    RTXT_STEP_SIGN: "Sign",
    RTXT_STEP_SIGN_DESC: "Draw a signature; it is placed on the PDF.",
    RTXT_STEP_PUBLISH: "Publish",
    RTXT_STEP_PUBLISH_DESC: "Close the document. Signed files can no longer be changed.",
    RTXT_MENU_DASHBOARD_DESC:
      "Users, sign-ups per month and documents by status.",
    RTXT_MENU_PROCEDURE_DESC: "Create, sign and publish your documents.",
    RTXT_MENU_ASSISTANT_DESC: "Ask about your documents in plain language.",
    RTXT_MENU_USERS_DESC: "Search accounts, import from and export to Excel.",
    RTXT_MENU_PERMISSION_DESC:
      "Choose what each role may do. No deployment needed.",
    RTXT_MENU_AUDIT_DESC: "See who did what, when, and how it ended.",
    RTXT_MENU_SHOP_DESC: "See products and buy them.",
    RTXT_MENU_ORDERS_DESC: "Follow and pay your orders.",
    RTXT_MENU_PRODUCTS_DESC: "Post products one by one or from Excel.",
    RTXT_TECH_PERMISSION: "Permissions from data",
    RTXT_TECH_PERMISSION_DESC:
      "An ASP.NET Core policy provider checks each request against the role's stored permissions.",
    RTXT_TECH_JOB: "Background jobs",
    RTXT_TECH_JOB_DESC:
      "Excel files are built by a queue and a worker while the page shows the progress.",
    RTXT_TECH_IMPORT: "Two-step import",
    RTXT_TECH_IMPORT_DESC:
      "Rows are checked and shown first, then checked again when saved.",
    RTXT_TECH_AI: "AI that degrades well",
    RTXT_TECH_AI_DESC:
      "Semantic Kernel streams the answer, personal data is masked, and rules answer when the model is down.",
    RTXT_TECH_SECURITY: "Account security",
    RTXT_TECH_SECURITY_DESC:
      "PBKDF2 passwords, hashed refresh tokens, rate limits and an audit log.",
    RTXT_TECH_QUALITY: "Automated checks",
    RTXT_TECH_QUALITY_DESC:
      "Every push builds both applications and runs the API tests.",
  },
  vi: {
    RTXT_HOME_TITLE: "Xin chào, {0}",
    RTXT_HOME_DESC:
      "DocFlow giữ tài liệu ở một nơi từ bản nháp đến khi công khai, và ghi lại mọi bước quan trọng.",
    RTXT_HOME_START: "Tạo tài liệu",
    RTXT_HOME_FEATURES: "Bạn có thể làm gì",
    RTXT_HOME_TECH: "Cách xây dựng",
    RTXT_STEP_CREATE: "Tạo",
    RTXT_STEP_CREATE_DESC: "Tải lên hoặc soạn file PDF, Word, Excel, ảnh.",
    RTXT_STEP_SIGN: "Ký",
    RTXT_STEP_SIGN_DESC: "Vẽ chữ ký, chữ ký được đặt lên PDF.",
    RTXT_STEP_PUBLISH: "Công khai",
    RTXT_STEP_PUBLISH_DESC: "Hoàn tất tài liệu. File đã ký không thể sửa nữa.",
    RTXT_MENU_DASHBOARD_DESC:
      "Người dùng, lượt đăng ký theo tháng, tài liệu theo trạng thái.",
    RTXT_MENU_PROCEDURE_DESC: "Tạo, ký và công khai tài liệu của bạn.",
    RTXT_MENU_ASSISTANT_DESC: "Hỏi về tài liệu của bạn bằng ngôn ngữ tự nhiên.",
    RTXT_MENU_USERS_DESC: "Tìm tài khoản, nhập và xuất Excel.",
    RTXT_MENU_PERMISSION_DESC:
      "Chọn quyền cho từng vai trò, không cần triển khai lại.",
    RTXT_MENU_AUDIT_DESC: "Xem ai đã làm gì, khi nào, kết quả ra sao.",
    RTXT_MENU_SHOP_DESC: "Xem và mua sản phẩm.",
    RTXT_MENU_ORDERS_DESC: "Theo dõi và thanh toán đơn hàng.",
    RTXT_MENU_PRODUCTS_DESC: "Đăng sản phẩm từng cái hoặc từ Excel.",
    RTXT_TECH_PERMISSION: "Phân quyền theo dữ liệu",
    RTXT_TECH_PERMISSION_DESC:
      "Policy provider của ASP.NET Core kiểm tra từng request theo quyền đã lưu của vai trò.",
    RTXT_TECH_JOB: "Tác vụ nền",
    RTXT_TECH_JOB_DESC:
      "File Excel do hàng đợi và worker tạo, trang hiển thị tiến độ.",
    RTXT_TECH_IMPORT: "Nhập hai bước",
    RTXT_TECH_IMPORT_DESC:
      "Các dòng được kiểm tra và xem trước, rồi kiểm tra lại khi lưu.",
    RTXT_TECH_AI: "AI có phương án dự phòng",
    RTXT_TECH_AI_DESC:
      "Semantic Kernel trả lời từng phần, dữ liệu cá nhân được che, và luật có sẵn trả lời khi model lỗi.",
    RTXT_TECH_SECURITY: "Bảo mật tài khoản",
    RTXT_TECH_SECURITY_DESC:
      "Mật khẩu PBKDF2, refresh token được băm, giới hạn tần suất và nhật ký.",
    RTXT_TECH_QUALITY: "Kiểm tra tự động",
    RTXT_TECH_QUALITY_DESC:
      "Mỗi lần push đều build cả hai ứng dụng và chạy test API.",
  },
  ja: {
    RTXT_HOME_TITLE: "ようこそ、{0}さん",
    RTXT_HOME_DESC: "DocFlowは下書きから公開まで文書を一か所で管理し、重要な操作をすべて記録します。",
    RTXT_HOME_START: "文書を作成",
    RTXT_HOME_FEATURES: "できること",
    RTXT_HOME_TECH: "技術的な特徴",
    RTXT_STEP_CREATE: "作成",
    RTXT_STEP_CREATE_DESC: "PDF、Word、Excel、画像を登録または作成します。",
    RTXT_STEP_SIGN: "署名",
    RTXT_STEP_SIGN_DESC: "手書きの署名をPDFに配置します。",
    RTXT_STEP_PUBLISH: "公開",
    RTXT_STEP_PUBLISH_DESC: "文書を確定します。署名後は変更できません。",
    RTXT_MENU_DASHBOARD_DESC: "ユーザー数、月別登録数、状態別の文書数。",
    RTXT_MENU_PROCEDURE_DESC: "文書の作成、署名、公開。",
    RTXT_MENU_ASSISTANT_DESC: "文書について自然な言葉で質問できます。",
    RTXT_MENU_USERS_DESC: "アカウントの検索、Excelの取り込みと出力。",
    RTXT_MENU_PERMISSION_DESC: "役割ごとの権限を再デプロイなしで変更。",
    RTXT_MENU_AUDIT_DESC: "誰がいつ何をしたかを確認。",
    RTXT_MENU_SHOP_DESC: "商品を見て購入できます。",
    RTXT_MENU_ORDERS_DESC: "注文の確認と支払い。",
    RTXT_MENU_PRODUCTS_DESC: "商品を1件ずつ、またはExcelから登録。",
    RTXT_TECH_PERMISSION: "データで管理する権限",
    RTXT_TECH_PERMISSION_DESC: "ASP.NET Coreのポリシープロバイダーが、保存された権限で各リクエストを検証します。",
    RTXT_TECH_JOB: "バックグラウンド処理",
    RTXT_TECH_JOB_DESC: "Excelはキューとワーカーが作成し、画面に進捗を表示します。",
    RTXT_TECH_IMPORT: "2段階の取り込み",
    RTXT_TECH_IMPORT_DESC: "行を検証して表示し、保存時に再検証します。",
    RTXT_TECH_AI: "止まらないAI",
    RTXT_TECH_AI_DESC: "Semantic Kernelが回答を逐次表示し、個人情報を伏せ、モデル停止時はルールで回答します。",
    RTXT_TECH_SECURITY: "アカウントの保護",
    RTXT_TECH_SECURITY_DESC: "PBKDF2、ハッシュ化したリフレッシュトークン、レート制限、監査ログ。",
    RTXT_TECH_QUALITY: "自動チェック",
    RTXT_TECH_QUALITY_DESC: "プッシュごとに両アプリをビルドし、APIテストを実行します。",
  },
};

SalRegisterLocalLabels(STR_HOME_RESOURCE, hshHomeLabels);

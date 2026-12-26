import { SalRegisterLocalLabels } from "~/Gadgets/Aecg_Localization";
import type { ResourceBundle } from "~/Gadgets/Aecg_Localization";

export const STR_ASSISTANT_RESOURCE = "Aecr_Assistant";

const hshAssistantLabels: ResourceBundle = {
  en: {
    RTXT_ASSISTANT_TITLE: "AI assistant",
    RTXT_ASSISTANT_DESC:
      "Answers questions about your own documents. It sees names, types, statuses and dates, not the files.",
    RTXT_ASSISTANT_START: "Ask a question, or start with one of these:",
    RTXT_ASSISTANT_PLACEHOLDER: "Ask about your documents",
    RTXT_ASSISTANT_SEND: "Send",
    RTXT_ASSISTANT_STOP: "Stop",
    RTXT_ASSISTANT_THINKING: "Reading your documents…",
    RTXT_ASSISTANT_RULES:
      "The language model is offline. This summary is computed from your documents.",
    RTXT_EXAMPLE_COUNT: "How many documents do I have?",
    RTXT_EXAMPLE_SIGN: "Which documents are waiting for a signature?",
    RTXT_EXAMPLE_PUBLISH: "What can I publish now?",
  },
  vi: {
    RTXT_ASSISTANT_TITLE: "Trợ lý AI",
    RTXT_ASSISTANT_DESC:
      "Trả lời câu hỏi về tài liệu của bạn. Trợ lý chỉ thấy tên, loại, trạng thái và ngày, không đọc nội dung file.",
    RTXT_ASSISTANT_START: "Đặt câu hỏi, hoặc bắt đầu với gợi ý:",
    RTXT_ASSISTANT_PLACEHOLDER: "Hỏi về tài liệu của bạn",
    RTXT_ASSISTANT_SEND: "Gửi",
    RTXT_ASSISTANT_STOP: "Dừng",
    RTXT_ASSISTANT_THINKING: "Đang xem tài liệu của bạn…",
    RTXT_ASSISTANT_RULES:
      "Model ngôn ngữ đang ngoại tuyến. Phần tóm tắt này được tính từ tài liệu của bạn.",
    RTXT_EXAMPLE_COUNT: "Tôi có bao nhiêu tài liệu?",
    RTXT_EXAMPLE_SIGN: "Tài liệu nào đang chờ ký?",
    RTXT_EXAMPLE_PUBLISH: "Tôi có thể công khai tài liệu nào?",
  },
  ja: {
    RTXT_ASSISTANT_TITLE: "AIアシスタント",
    RTXT_ASSISTANT_DESC: "ご自身の文書に関する質問に答えます。名前、種類、状態、日付のみを参照し、ファイルの中身は読みません。",
    RTXT_ASSISTANT_START: "質問を入力するか、例から選んでください。",
    RTXT_ASSISTANT_PLACEHOLDER: "文書について質問",
    RTXT_ASSISTANT_SEND: "送信",
    RTXT_ASSISTANT_STOP: "停止",
    RTXT_ASSISTANT_THINKING: "文書を確認しています…",
    RTXT_ASSISTANT_RULES: "言語モデルは停止中です。この要約は文書から計算しました。",
    RTXT_EXAMPLE_COUNT: "文書は何件ありますか？",
    RTXT_EXAMPLE_SIGN: "署名待ちの文書はどれですか？",
    RTXT_EXAMPLE_PUBLISH: "今すぐ公開できる文書は？",
  },
};

SalRegisterLocalLabels(STR_ASSISTANT_RESOURCE, hshAssistantLabels);

import { httpResponse } from "~/Gadgets/Common/Aceg_Api";
import { SalGetCurrentLanguage } from "~/Gadgets/Aecg_Localization";
import { getHistory } from "~/Models/Assistant/Aecm_Assistant";
import type { ChatChunk, ChatMessage } from "~/Models/Assistant/Aecm_Assistant";

const STR_EVENT_PREFIX = "data: ";

// Sends the question and yields the answer part by part (server-sent events).
export async function* SalAjxStreamChat(
  strUserInput: string,
  arrMessages: ChatMessage[],
  objSignal: AbortSignal,
): AsyncGenerator<ChatChunk> {
  const res = await httpResponse("/p_llmserver.ctr/stream_chat", {
    method: "POST",
    signal: objSignal,
    body: JSON.stringify({
      strUserInput,
      strLanguage: SalGetCurrentLanguage(),
      arrHistory: getHistory(arrMessages),
    }),
  });
  const objReader = res.body!.pipeThrough(new TextDecoderStream()).getReader();
  let strBuffer = "";
  try {
    while (true) {
      const { value: strPart, done: bolDone } = await objReader.read();
      if (bolDone) return;
      strBuffer += strPart;
      // An event ends with an empty line; keep an unfinished one for the next part.
      const arrEvents = strBuffer.split("\n\n");
      strBuffer = arrEvents.pop() ?? "";
      for (const strEvent of arrEvents) {
        const strData = strEvent.slice(STR_EVENT_PREFIX.length);
        if (strData === "[DONE]") return;
        yield JSON.parse(strData) as ChatChunk;
      }
    }
  } finally {
    await objReader.cancel().catch(() => undefined);
  }
}

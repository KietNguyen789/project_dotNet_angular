export interface ChatMessage {
  strRole: "user" | "assistant";
  strContent: string;
  // "model" = language model, "rules" = computed from the documents without a model.
  strSource?: "model" | "rules";
}

export interface ChatChunk {
  strSource: "model" | "rules";
  strText: string;
}

const INT_HISTORY_LENGTH = 8;

export function getHistory(arrMessages: ChatMessage[]) {
  return arrMessages
    .filter((objMessage) => objMessage.strContent)
    .slice(-INT_HISTORY_LENGTH)
    .map(({ strRole, strContent }) => ({ strRole, strContent }));
}

// Adds a streamed part to the last message.
export function appendChunk(arrMessages: ChatMessage[], objChunk: ChatChunk): ChatMessage[] {
  const objLast = arrMessages.at(-1);
  if (!objLast) return arrMessages;
  return [
    ...arrMessages.slice(0, -1),
    {
      ...objLast,
      strContent: objLast.strContent + objChunk.strText,
      strSource: objChunk.strSource,
    },
  ];
}

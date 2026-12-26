import { useEffect, useRef } from "react";
import type { LabelTable } from "~/Gadgets/Aecg_Localization";
import type { ChatMessage } from "~/Models/Assistant/Aecm_Assistant";

const arrExampleKeys = ["RTXT_EXAMPLE_COUNT", "RTXT_EXAMPLE_SIGN", "RTXT_EXAMPLE_PUBLISH"];

type AssistantMessagesProps = {
  arrMessages: ChatMessage[];
  bolBusy: boolean;
  hshLocalLabels: LabelTable;
  fncOnAsk: (strQuestion: string) => void;
};

export function Aece_AssistantMessages({
  arrMessages,
  bolBusy,
  hshLocalLabels,
  fncOnAsk,
}: AssistantMessagesProps) {
  const objListRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    objListRef.current?.scrollTo({ top: objListRef.current.scrollHeight });
  }, [arrMessages]);

  if (arrMessages.length === 0) {
    return (
      <div className="assistant__empty">
        <p>{hshLocalLabels.RTXT_ASSISTANT_START}</p>
        <div className="assistant__examples">
          {arrExampleKeys.map((strKey) => (
            <button key={strKey} type="button" onClick={() => fncOnAsk(hshLocalLabels[strKey])}>
              {hshLocalLabels[strKey]}
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div ref={objListRef} className="assistant__messages" aria-live="polite" aria-busy={bolBusy}>
      {arrMessages.map((objMessage, intIndex) => (
        <div
          key={intIndex}
          className={`assistant__message assistant__message--${objMessage.strRole}`}
        >
          {objMessage.strContent || hshLocalLabels.RTXT_ASSISTANT_THINKING}
          {objMessage.strSource === "rules" ? (
            <small>{hshLocalLabels.RTXT_ASSISTANT_RULES}</small>
          ) : null}
        </div>
      ))}
    </div>
  );
}

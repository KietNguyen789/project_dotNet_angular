import { useEffect, useMemo, useRef, useState } from "react";
import { SalAjxStreamChat } from "~/Controller/Assistant/Aecc_Assistant";
import { SalGetLocalLabels } from "~/Gadgets/Aecg_Localization";
import { appendChunk } from "~/Models/Assistant/Aecm_Assistant";
import type { ChatMessage } from "~/Models/Assistant/Aecm_Assistant";
import { STR_ASSISTANT_RESOURCE } from "~/Resources/Aecr_Assistant";
import { Aece_AssistantForm } from "../ElementScripts/Aece_AssistantForm";
import { Aece_AssistantMessages } from "../ElementScripts/Aece_AssistantMessages";
import "../Styles/Aecs_Assistant.less";

export function Aecl_Assistant() {
  const hshLocalLabels = useMemo(() => SalGetLocalLabels(STR_ASSISTANT_RESOURCE), []);
  const [arrMessages, setArrMessages] = useState<ChatMessage[]>([]);
  const [bolBusy, setBolBusy] = useState(false);
  const [strError, setStrError] = useState("");
  const objControllerRef = useRef<AbortController | null>(null);

  useEffect(() => () => objControllerRef.current?.abort(), []);

  async function handleAsk(strQuestion: string) {
    const objController = new AbortController();
    objControllerRef.current = objController;
    setBolBusy(true);
    setStrError("");
    setArrMessages([
      ...arrMessages,
      { strRole: "user", strContent: strQuestion },
      { strRole: "assistant", strContent: "" },
    ]);
    try {
      for await (const objChunk of SalAjxStreamChat(
        strQuestion,
        arrMessages,
        objController.signal,
      )) {
        setArrMessages((arrPrevious) => appendChunk(arrPrevious, objChunk));
      }
    } catch (ex) {
      if (!objController.signal.aborted) {
        setStrError(ex instanceof Error ? ex.message : String(ex));
      }
    } finally {
      // Stopped or failed before the first word: remove the empty bubble.
      setArrMessages((arrPrevious) =>
        arrPrevious.at(-1)?.strContent === "" ? arrPrevious.slice(0, -1) : arrPrevious,
      );
      setBolBusy(false);
    }
  }

  return (
    <div className="page">
      <header className="page__header">
        <div>
          <h1 className="page__title">{hshLocalLabels.RTXT_ASSISTANT_TITLE}</h1>
          <p>{hshLocalLabels.RTXT_ASSISTANT_DESC}</p>
        </div>
      </header>
      <section className="panel assistant">
        <Aece_AssistantMessages
          arrMessages={arrMessages}
          bolBusy={bolBusy}
          hshLocalLabels={hshLocalLabels}
          fncOnAsk={handleAsk}
        />
        {strError ? (
          <p className="page__message page__message--error" role="alert">
            {strError}
          </p>
        ) : null}
        <Aece_AssistantForm
          bolBusy={bolBusy}
          hshLocalLabels={hshLocalLabels}
          fncOnAsk={handleAsk}
          onStop={() => objControllerRef.current?.abort()}
        />
      </section>
    </div>
  );
}

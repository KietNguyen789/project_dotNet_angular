import { useState } from "react";
import type { FormEvent } from "react";
import { AecButton } from "~/Gadgets/Common/Components/Button";
import { AecInput } from "~/Gadgets/Common/Components/Input";
import type { LabelTable } from "~/Gadgets/Aecg_Localization";

const INT_MAX_QUESTION_LENGTH = 1000;

type AssistantFormProps = {
  bolBusy: boolean;
  hshLocalLabels: LabelTable;
  fncOnAsk: (strQuestion: string) => void;
  onStop: () => void;
};

export function Aece_AssistantForm({
  bolBusy,
  hshLocalLabels,
  fncOnAsk,
  onStop,
}: AssistantFormProps) {
  const [strQuestion, setStrQuestion] = useState("");

  function handleSubmit(objEvent: FormEvent<HTMLFormElement>) {
    objEvent.preventDefault();
    const strTrimmed = strQuestion.trim();
    if (!strTrimmed || bolBusy) return;
    setStrQuestion("");
    fncOnAsk(strTrimmed);
  }

  return (
    <form className="assistant__form" onSubmit={handleSubmit}>
      <AecInput
        aria-label={hshLocalLabels.RTXT_ASSISTANT_PLACEHOLDER}
        placeholder={hshLocalLabels.RTXT_ASSISTANT_PLACEHOLDER}
        maxLength={INT_MAX_QUESTION_LENGTH}
        value={strQuestion}
        onChange={(objEvent) => setStrQuestion(objEvent.target.value)}
      />
      {bolBusy ? (
        <AecButton strVariant="secondary" onClick={onStop}>
          {hshLocalLabels.RTXT_ASSISTANT_STOP}
        </AecButton>
      ) : (
        <AecButton type="submit" disabled={!strQuestion.trim()}>
          {hshLocalLabels.RTXT_ASSISTANT_SEND}
        </AecButton>
      )}
    </form>
  );
}

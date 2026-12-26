// Loads data for a view: loading, error, reload, and cancelling an outdated answer.
// Pass a stable function (module function or useCallback); a new function loads again.
import { useCallback, useEffect, useState } from "react";

export interface RequestState<T> {
  objData: T | null;
  bolLoading: boolean;
  strError: string;
  fncReload: () => void;
}

interface RequestResult<T> {
  fncLoad: () => Promise<T>;
  intVersion: number;
  objData: T | null;
  strError: string;
}

export function useRequest<T>(fncLoad: () => Promise<T>): RequestState<T> {
  const [intVersion, setIntVersion] = useState(0);
  const [objResult, setObjResult] = useState<RequestResult<T> | null>(null);

  useEffect(() => {
    let bolActive = true;
    fncLoad()
      .then((objData) => {
        if (bolActive) setObjResult({ fncLoad, intVersion, objData, strError: "" });
      })
      .catch((ex: unknown) => {
        if (!bolActive) return;
        const strError = ex instanceof Error ? ex.message : String(ex);
        setObjResult({ fncLoad, intVersion, objData: null, strError });
      });
    return () => {
      bolActive = false;
    };
  }, [fncLoad, intVersion]);

  const bolCurrent =
    objResult?.fncLoad === fncLoad && objResult.intVersion === intVersion;
  return {
    // The previous data stays on screen while the next page loads.
    objData: objResult?.objData ?? null,
    bolLoading: !bolCurrent,
    strError: bolCurrent ? objResult.strError : "",
    fncReload: useCallback(() => setIntVersion((intPrevious) => intPrevious + 1), []),
  };
}

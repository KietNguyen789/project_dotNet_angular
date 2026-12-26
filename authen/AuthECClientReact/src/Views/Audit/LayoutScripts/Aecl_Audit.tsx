import { useCallback, useMemo, useState } from "react";
import { SalAjxGetAuditList } from "~/Controller/Audit/Aecc_Audit";
import { AecInput } from "~/Gadgets/Common/Components/Input";
import { SalGetLocalLabels } from "~/Gadgets/Aecg_Localization";
import { useDebounce } from "~/Gadgets/Aecg_UseDebounce";
import { useRequest } from "~/Gadgets/Aecg_UseRequest";
import { STR_AUDIT_RESOURCE } from "~/Resources/Aecr_Audit";
import { Aece_AuditTable } from "../ElementScripts/Aece_AuditTable";
import "../Styles/Aecs_Audit.less";

const INT_PAGE_SIZE = 15;

export function Aecl_Audit() {
  const hshLocalLabels = useMemo(() => SalGetLocalLabels(STR_AUDIT_RESOURCE), []);
  const [strSearch, setStrSearch] = useState("");
  const [intPage, setIntPage] = useState(1);
  const strDelayedSearch = useDebounce(strSearch.trim());
  const { objData, bolLoading, strError } = useRequest(
    useCallback(
      () => SalAjxGetAuditList(strDelayedSearch, intPage, INT_PAGE_SIZE),
      [strDelayedSearch, intPage],
    ),
  );

  function handleSearch(strValue: string) {
    setStrSearch(strValue);
    setIntPage(1);
  }

  return (
    <div className="page">
      <header className="page__header">
        <div>
          <h1 className="page__title">{hshLocalLabels.RTXT_AUDIT_TITLE}</h1>
          <p>{hshLocalLabels.RTXT_AUDIT_DESC}</p>
        </div>
      </header>
      {strError ? (
        <p className="page__message page__message--error" role="alert">
          {strError}
        </p>
      ) : null}
      <div className="panel">
        <div className="audit-search">
          <AecInput
            type="search"
            aria-label={hshLocalLabels.RTXT_AUDIT_SEARCH}
            placeholder={hshLocalLabels.RTXT_AUDIT_SEARCH}
            value={strSearch}
            onChange={(objEvent) => handleSearch(objEvent.target.value)}
          />
        </div>
        <Aece_AuditTable
          // The table keeps its own page number; a new search starts at page 1 again.
          key={strDelayedSearch}
          arrRows={objData?.data ?? []}
          intTotalRows={objData?.total ?? 0}
          intPageSize={INT_PAGE_SIZE}
          bolLoading={bolLoading && !objData}
          hshLocalLabels={hshLocalLabels}
          fncOnChangePage={setIntPage}
        />
      </div>
    </div>
  );
}

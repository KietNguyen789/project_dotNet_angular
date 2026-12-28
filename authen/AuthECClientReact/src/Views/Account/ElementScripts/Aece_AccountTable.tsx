import { useEffect, useMemo, useState } from "react";
import { AecInput } from "~/Gadgets/Common/Components/Input";
import { AecTable } from "~/Gadgets/Common/Components/Table";
import type { CommonTableColumn } from "~/Gadgets/Common/Components/Table";
import { SalFormatLabel } from "~/Gadgets/Aecg_Localization";
import type { LabelTable } from "~/Gadgets/Aecg_Localization";
import { useAppDispatch, useAppSelector } from "~/Gadgets/Aecg_Store";
import { useDebounce } from "~/Gadgets/Aecg_UseDebounce";
import type { AccountDto } from "~/Models/Account/Aecm_Account";
import { GetAccountListThunk } from "~/Store/Account/Aecc_AccountThunk";
import {
  selectAccountRows,
  selectAccountTotalRows,
} from "~/Store/Account/Aecu_AccountSelector";

const INT_PAGE_SIZE = 10;

type AccountTableProps = {
  // Changes when the list has to be loaded again.
  intVersion: number;
  bolCanDelete: boolean;
  // Roles to choose from; empty = the role is only shown.
  arrRoles: string[];
  hshLocalLabels: LabelTable;
  fncOnDelete: (objAccount: AccountDto) => void;
  fncOnChangeRole: (objAccount: AccountDto, strRole: string) => void;
};

export function Aece_AccountTable({
  intVersion,
  bolCanDelete,
  arrRoles,
  hshLocalLabels,
  fncOnDelete,
  fncOnChangeRole,
}: AccountTableProps) {
  const fncDispatch = useAppDispatch();
  const arrRows = useAppSelector(selectAccountRows);
  const intTotalRows = useAppSelector(selectAccountTotalRows);
  const [strSearch, setStrSearch] = useState("");
  const [intPageIndex, setIntPageIndex] = useState(1);
  const strDelayedSearch = useDebounce(strSearch.trim());

  const arrColumns = useMemo<CommonTableColumn<AccountDto>[]>(
    () => [
      { strKey: "fullName", strTitle: hshLocalLabels.RTXT_COL_FULL_NAME },
      { strKey: "email", strTitle: hshLocalLabels.RTXT_COL_EMAIL },
      {
        strKey: "role",
        strTitle: hshLocalLabels.RTXT_COL_ROLE,
        renderCell: (objRow) =>
          arrRoles.length === 0 ? (
            objRow.role
          ) : (
            <select
              className="account-role"
              aria-label={SalFormatLabel(hshLocalLabels.RTXT_ROLE_OF, objRow.email)}
              value={objRow.role}
              onChange={(objEvent) => fncOnChangeRole(objRow, objEvent.target.value)}
            >
              {arrRoles.map((strRole) => (
                <option key={strRole} value={strRole}>
                  {strRole}
                </option>
              ))}
            </select>
          ),
      },
      {
        strKey: "isActive",
        strTitle: hshLocalLabels.RTXT_COL_STATUS,
        renderCell: (objRow) => (
          <span
            className={`account-status${objRow.isActive ? "" : " account-status--locked"}`}
          >
            {objRow.isActive
              ? hshLocalLabels.RTXT_STATUS_ACTIVE
              : hshLocalLabels.RTXT_STATUS_LOCKED}
          </span>
        ),
      },
    ],
    [hshLocalLabels, arrRoles, fncOnChangeRole],
  );

  useEffect(() => {
    const objRequest = fncDispatch(
      GetAccountListThunk({
        search: strDelayedSearch,
        page: intPageIndex,
        pageSize: INT_PAGE_SIZE,
      }),
    );
    return () => objRequest.abort();
  }, [fncDispatch, strDelayedSearch, intPageIndex, intVersion]);

  function handleSearch(strValue: string) {
    setStrSearch(strValue);
    setIntPageIndex(1);
  }

  return (
    <div className="panel">
      <div className="account-search">
        <AecInput
          type="search"
          aria-label={hshLocalLabels.RTXT_ACCOUNT_SEARCH}
          placeholder={hshLocalLabels.RTXT_ACCOUNT_SEARCH}
          value={strSearch}
          onChange={(objEvent) => handleSearch(objEvent.target.value)}
        />
      </div>
      <div className="common-table">
        <AecTable
          // The table keeps its own page number; a new search starts at page 1 again.
          key={strDelayedSearch}
          arrRows={arrRows}
          arrColumns={arrColumns}
          actionArrBtn={bolCanDelete ? ["modify", "delete"] : []}
          strActionTitle={hshLocalLabels.RTXT_COL_ACTION}
          hshActionLabels={{
            modify: hshLocalLabels.RTXT_MODIFY,
            delete: hshLocalLabels.RTXT_LOCK,
          }}
          intTotalRows={intTotalRows}
          intPageSize={INT_PAGE_SIZE}
          strRowKey="id"
          strEmptyText={hshLocalLabels.RTXT_ACCOUNT_EMPTY}
          onChangePage={setIntPageIndex}
          fncOnAction={(strAction, objRow) => {
            if (strAction === "delete") fncOnDelete(objRow);
          }}
        />
      </div>
    </div>
  );
}

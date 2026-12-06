import { useEffect, useState } from "react";
import { AecTable } from "~/Gadgets/Common/Components/Table";
import type { CommonTableColumn } from "~/Gadgets/Common/Components/Table";
import { useAppDispatch, useAppSelector } from "~/Gadgets/Aecg_Store";
import { GetAccountListThunk } from "~/Store/Account/Aecc_AccountThunk";
import {
  selectAccountRows,
  selectAccountTotalRows,
} from "~/Store/Account/Aecu_AccountSelector";
//import type { AccountDto } from "~/Models/Account/Aecm_Account";

const INT_PAGE_SIZE = 10;

const arrColumns: CommonTableColumn<any>[] = [
  { strKey: "id", strTitle: "ID", strWidth: "80px" },
  { strKey: "userName", strTitle: "User name" },
  { strKey: "email", strTitle: "Email" },
];

export function Aece_AccountTable() {
  const fncDispatch = useAppDispatch();
  const arrRows = useAppSelector(selectAccountRows);
  const intTotalRows = useAppSelector(selectAccountTotalRows);
  const [intPageIndex, setIntPageIndex] = useState(1);

  useEffect(() => {
    const objRequest = fncDispatch(
      GetAccountListThunk({ search: "", page: 1, pageSize: INT_PAGE_SIZE }),
    );
    return () => objRequest.abort();
  }, [fncDispatch, intPageIndex]);

  return (
    <div className="common-table">
      <AecTable
        arrRows={arrRows}
        arrColumns={arrColumns}
        actionArrBtn={["modify", "delete"]}
        intTotalRows={intTotalRows}
        strRowKey="id"
        onChangePage={setIntPageIndex}
      />
    </div>
  );
}

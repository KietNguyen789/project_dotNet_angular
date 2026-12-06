import { Aece_CommonTable } from "../ElementScripts/Aece_CommonTable";
import type {
  CommonTableColumn,
  CommonTableGridProps,
} from "../ElementScripts/Aece_CommonTable";
import { Aece_CommonTablePagination } from "../ElementScripts/Aece_CommonTablePagination";
import "../Styles/Aecs_CommonTable.less";
import { useState } from "react";

export type { CommonTableColumn };

export type CommonTableProps<TObjRow> = Omit<
  CommonTableGridProps<TObjRow>,
  "intStartIndex"
> & {
  intMaxVisiblePages?: number;
  intInitialPage?: number;
  strClassName?: string;
  intTotalRows?: number;
  actionArrBtn?: string[];
  onChangePage?: (intPage: number) => void;
};

// Layout only wires the elements together; all building logic lives in the elements.
export function AecTable({intTotalRows = 0,intMaxVisiblePages = 2, intInitialPage = 1, arrRows = [], arrColumns = [], strRowKey, onChangePage, actionArrBtn = []}: CommonTableProps<any>) {
  const intPageSize = arrRows.length;
  const [intCurrentPage, setIntCurrentPage] = useState(intInitialPage);
  const intTotalPages = Math.ceil(intTotalRows / intPageSize);
  const intStartIndex = 0
  function handleChangePage(intPage: number) {
    if (intPage < 1 || intPage > intTotalPages || intPage === intCurrentPage) {
      return;
    }
    setIntCurrentPage(intPage);
    onChangePage?.(intPage);
  }

  return (
    <div>
      <Aece_CommonTable
        arrRows={arrRows}
        arrColumns={arrColumns}
        arrActionBtn={actionArrBtn}
        strRowKey={strRowKey}
        intStartIndex={intStartIndex}
      />
      <Aece_CommonTablePagination
        intCurrentPage={intCurrentPage}
        intTotalPages={intTotalPages}
        intMaxVisiblePages={intMaxVisiblePages}
        onChangePage={handleChangePage}
      />
    </div>
  );
}

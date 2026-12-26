import { useMemo } from "react";
import { AecTable } from "~/Gadgets/Common/Components/Table";
import type { CommonTableColumn } from "~/Gadgets/Common/Components/Table";
import { SalGetCurrentLanguage } from "~/Gadgets/Aecg_Localization";
import type { LabelTable } from "~/Gadgets/Aecg_Localization";
import { isSuccessful } from "~/Models/Audit/Aecm_Audit";
import type { AuditLogDto } from "~/Models/Audit/Aecm_Audit";

type AuditTableProps = {
  arrRows: AuditLogDto[];
  intTotalRows: number;
  intPageSize: number;
  bolLoading: boolean;
  hshLocalLabels: LabelTable;
  fncOnChangePage: (intPage: number) => void;
};

export function Aece_AuditTable(objProps: AuditTableProps) {
  const { hshLocalLabels } = objProps;
  const arrColumns = useMemo<CommonTableColumn<AuditLogDto>[]>(
    () => [
      {
        strKey: "createdAt",
        strTitle: hshLocalLabels.RTXT_AUDIT_TIME,
        renderCell: (objRow) =>
          new Date(objRow.createdAt).toLocaleString(SalGetCurrentLanguage()),
      },
      { strKey: "userEmail", strTitle: hshLocalLabels.RTXT_AUDIT_USER },
      {
        strKey: "action",
        strTitle: hshLocalLabels.RTXT_AUDIT_ACTION,
        renderCell: (objRow) => <code>{objRow.action}</code>,
      },
      {
        strKey: "statusCode",
        strTitle: hshLocalLabels.RTXT_AUDIT_RESULT,
        renderCell: (objRow) => (
          <span
            className={`audit-result audit-result--${isSuccessful(objRow) ? "ok" : "failed"}`}
          >
            {isSuccessful(objRow)
              ? hshLocalLabels.RTXT_AUDIT_OK
              : `${hshLocalLabels.RTXT_AUDIT_FAILED} (${objRow.statusCode})`}
          </span>
        ),
      },
      { strKey: "ip", strTitle: "IP" },
    ],
    [hshLocalLabels],
  );

  return (
    <div className="common-table">
      <AecTable
        arrRows={objProps.arrRows}
        arrColumns={arrColumns}
        strRowKey="id"
        intTotalRows={objProps.intTotalRows}
        intPageSize={objProps.intPageSize}
        bolLoading={objProps.bolLoading}
        strEmptyText={hshLocalLabels.RTXT_AUDIT_EMPTY}
        strLoadingText={hshLocalLabels.RTXT_AUDIT_LOADING}
        onChangePage={objProps.fncOnChangePage}
      />
    </div>
  );
}

import type { ReactNode } from "react";
import { useNavigate } from "react-router-dom";

export type CommonTableColumn<TObjRow> = {
  strKey: keyof TObjRow & string;
  strTitle: string;
  strWidth?: string;
  strAlign?: "left" | "center" | "right";
  strClassName?: string;
  renderCell?: (objRow: TObjRow, intRowIndex: number) => ReactNode;
};

export type CommonTableGridProps<TObjRow> = {
  arrRows: TObjRow[];
  arrColumns: CommonTableColumn<TObjRow>[];
  arrActionBtn?: string[];
  // Text of the action buttons and of their column; the action name is the default.
  hshActionLabels?: Record<string, string>;
  strActionTitle?: string;
  intStartIndex?: number;
  strRowKey?: keyof TObjRow & string;
  strEmptyText?: string;
  strLoadingText?: string;
  bolLoading?: boolean;
  onRowClick?: (objRow: TObjRow, intRowIndex: number) => void;
  // Actions the table does not know itself ("modify" opens the profile page).
  fncOnAction?: (strAction: string, objRow: TObjRow) => void;
};

function getRowKey<TObjRow>(
  objRow: TObjRow,
  intRowIndex: number,
  strRowKey?: keyof TObjRow & string,
): string | number {
  if (!strRowKey) return intRowIndex;
  const objKeyValue = objRow[strRowKey];
  return objKeyValue === null || objKeyValue === undefined
    ? intRowIndex
    : String(objKeyValue);
}

function renderCellContent<TObjRow>(
  objRow: TObjRow,
  objColumn: CommonTableColumn<TObjRow>,
  intRowIndex: number,
): ReactNode {
  if (objColumn.renderCell) {
    return objColumn.renderCell(objRow, intRowIndex);
  }
  const objCellValue = objRow[objColumn.strKey];
  return objCellValue === null || objCellValue === undefined
    ? ""
    : String(objCellValue);
}

export function Aece_CommonTable<TObjRow>({
  arrRows,
  arrColumns,
  arrActionBtn = [],
  hshActionLabels = {},
  strActionTitle = "Action",
  intStartIndex = 0,
  strRowKey,
  strEmptyText = "No data",
  strLoadingText = "Loading...",
  bolLoading = false,
  onRowClick,
  fncOnAction,
}: CommonTableGridProps<TObjRow>) {
  const intColSpan = Math.max(1, arrColumns.length);
  const fncNavigate = useNavigate();
  const handleActionBtn = (key: string, objRow: any) => {
    switch (key) {
      case "modify":
        fncNavigate("/profile", { state: { objRow } });
        break;
      default:
        fncOnAction?.(key, objRow);
        break;
    }
  };

  return (
    <table className="common-table__grid">
      <thead>
        <tr>
          {arrColumns.map((objColumn) => (
            <th
              key={objColumn.strKey}
              scope="col"
              className={objColumn.strClassName}
              style={{
                width: objColumn.strWidth,
                textAlign: objColumn.strAlign,
              }}
            >
              {objColumn.strTitle}
            </th>
          ))}
          {arrActionBtn.length > 0 && (
            <th scope="col" className="common-table__action">
              {strActionTitle}
            </th>
          )}
        </tr>
      </thead>
      <tbody>
        {bolLoading ? (
          <tr>
            <td className="common-table__empty" colSpan={intColSpan}>
              {strLoadingText}
            </td>
          </tr>
        ) : arrRows.length === 0 ? (
          <tr>
            <td className="common-table__empty" colSpan={intColSpan}>
              {strEmptyText}
            </td>
          </tr>
        ) : (
          arrRows.map((objRow, intRowIndex) => {
            const intGlobalIndex = intStartIndex + intRowIndex;
            return (
              <tr
                key={getRowKey(objRow, intGlobalIndex, strRowKey)}
                className={
                  onRowClick ? "common-table__row--clickable" : undefined
                }
                onClick={() => onRowClick?.(objRow, intGlobalIndex)}
              >
                {arrColumns.map((objColumn) => (
                  <td
                    key={objColumn.strKey}
                    className={objColumn.strClassName}
                    style={{ textAlign: objColumn.strAlign }}
                  >
                    {renderCellContent(objRow, objColumn, intGlobalIndex)}
                  </td>
                ))}
                {arrActionBtn.length > 0 && (
                  <td className="common-table__action">
                    {arrActionBtn.map((strBtn) => {
                      return (
                        <button
                          key={strBtn}
                          className={`common-table__btn common-table__btn--${strBtn}`}
                          onClick={() => handleActionBtn(strBtn, objRow)}
                        >
                          {hshActionLabels[strBtn] ?? strBtn}
                        </button>
                      );
                    })}
                  </td>
                )}
              </tr>
            );
          })
        )}
      </tbody>
    </table>
  );
}

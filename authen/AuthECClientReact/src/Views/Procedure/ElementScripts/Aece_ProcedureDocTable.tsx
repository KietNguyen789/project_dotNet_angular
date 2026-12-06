import { useMemo } from "react";
import { AecButton } from "~/Gadgets/Common/Components/Button";
import type { CommonButtonVariant } from "~/Gadgets/Common/Components/Button";
import type { CommonTableColumn } from "~/Gadgets/Common/Components/Table";
import { Aece_CommonTable } from "~/Gadgets/Common/Components/Table/ElementScripts/Aece_CommonTable";
import "~/Gadgets/Common/Components/Table/Styles/Aecs_CommonTable.less";
import { useAppDispatch } from "~/Gadgets/Aecg_Store";
import { SalDownloadBase64File } from "~/Gadgets/Aecg_File";
import type { LabelTable } from "~/Gadgets/Aecg_Localization";
import {
  hshProcedureDocTypes,
  SalBuildDocFileName,
  SalIsDocActionEnabled,
} from "~/Models/Procedure/Aecm_Procedure";
import type {
  ProcedureDocAction,
  ProcedureDocDto,
  ProcedurePageConfig,
} from "~/Models/Procedure/Aecm_Procedure";
import { messageShown } from "~/Store/Procedure/Aecm_ProcedureSlice";

// Label key and button style of each action (strategy table, no if/else chain).
const hshActionDisplay: Record<
  ProcedureDocAction,
  { strLabelKey: string; strVariant: CommonButtonVariant }
> = {
  edit: { strLabelKey: "RTXT_ACTION_EDIT", strVariant: "secondary" },
  download: { strLabelKey: "RTXT_ACTION_DOWNLOAD", strVariant: "secondary" },
  save: { strLabelKey: "RTXT_ACTION_SAVE", strVariant: "primary" },
  sign: { strLabelKey: "RTXT_ACTION_SIGN", strVariant: "primary" },
  public: { strLabelKey: "RTXT_ACTION_PUBLIC", strVariant: "primary" },
};

const hshStatusLabelKeys: Record<ProcedureDocDto["strStatus"], string> = {
  draft: "RTXT_STATUS_DRAFT",
  saved: "RTXT_STATUS_SAVED",
  signed: "RTXT_STATUS_SIGNED",
  published: "RTXT_STATUS_PUBLISHED",
};

type ProcedureDocTableProps = {
  arrDocs: ProcedureDocDto[];
  objPageConfig: ProcedurePageConfig;
  hshLocalLabels: LabelTable;
  bolLoading: boolean;
  strBusyDocId: string | null;
  // Every action but "download", which the table handles itself.
  fncOnAction: (strAction: ProcedureDocAction, objDoc: ProcedureDocDto) => void;
};

export function Aece_ProcedureDocTable({
  arrDocs,
  objPageConfig,
  hshLocalLabels,
  bolLoading,
  strBusyDocId,
  fncOnAction,
}: ProcedureDocTableProps) {
  const fncDispatch = useAppDispatch();

  const arrColumns = useMemo<CommonTableColumn<ProcedureDocDto>[]>(() => {
    function downloadDoc(objDoc: ProcedureDocDto) {
      try {
        SalDownloadBase64File(
          objDoc.strContentBase64,
          objDoc.strMimeType,
          SalBuildDocFileName(objDoc),
        );
      } catch (ex) {
        console.error("Aece_ProcedureDocTable.tsx", ex);
        fncDispatch(
          messageShown({ strType: "error", strLabelKey: "RTXT_ERR_DOWNLOAD", arrArgs: [] }),
        );
      }
    }

    function handleAction(strAction: ProcedureDocAction, objDoc: ProcedureDocDto) {
      if (strAction === "download") downloadDoc(objDoc);
      else fncOnAction(strAction, objDoc);
    }

    return [
      {
        strKey: "strDocName",
        strTitle: hshLocalLabels.RTXT_COL_DOC_NAME,
        strClassName: "procedure-table__name",
        renderCell: (objDoc) => SalBuildDocFileName(objDoc),
      },
      {
        strKey: "strDocType",
        strTitle: hshLocalLabels.RTXT_COL_DOC_TYPE,
        strWidth: "110px",
        renderCell: (objDoc) => (
          <span className={`procedure-type procedure-type--${objDoc.strDocType}`}>
            {hshLocalLabels[hshProcedureDocTypes[objDoc.strDocType].strLabelKey]}
          </span>
        ),
      },
      {
        strKey: "strStatus",
        strTitle: hshLocalLabels.RTXT_COL_STATUS,
        strWidth: "190px",
        renderCell: (objDoc) => (
          <span className="procedure-status">
            <span className={`procedure-status__badge procedure-status__badge--${objDoc.strStatus}`}>
              {hshLocalLabels[hshStatusLabelKeys[objDoc.strStatus]]}
            </span>
            {objDoc.bolDirty && objDoc.strStatus !== "draft" ? (
              <span className="procedure-status__dirty">
                {hshLocalLabels.RTXT_STATUS_UNSAVED_CHANGES}
              </span>
            ) : null}
          </span>
        ),
      },
      {
        strKey: "strDocId",
        strTitle: hshLocalLabels.RTXT_COL_ACTION,
        strClassName: "procedure-table__actions",
        renderCell: (objDoc) => (
          <div className="procedure-table__action-list">
            {objPageConfig.arrActions.map((strAction) => {
              const objDisplay = hshActionDisplay[strAction];
              const bolBusy = strBusyDocId === objDoc.strDocId;
              return (
                <AecButton
                  key={strAction}
                  strSize="small"
                  strVariant={objDisplay.strVariant}
                  bolLoading={bolBusy && strAction !== "download" && strAction !== "edit"}
                  disabled={bolBusy || !SalIsDocActionEnabled(strAction, objDoc)}
                  onClick={() => handleAction(strAction, objDoc)}
                >
                  {hshLocalLabels[objDisplay.strLabelKey]}
                </AecButton>
              );
            })}
          </div>
        ),
      },
    ];
  }, [hshLocalLabels, objPageConfig, strBusyDocId, fncOnAction, fncDispatch]);

  return (
    <div className="common-table procedure-table">
      <Aece_CommonTable
        arrRows={arrDocs}
        arrColumns={arrColumns}
        strRowKey="strDocId"
        bolLoading={bolLoading && arrDocs.length === 0}
        strEmptyText={hshLocalLabels.RTXT_TABLE_EMPTY}
        strLoadingText={hshLocalLabels.RTXT_TABLE_LOADING}
      />
    </div>
  );
}

// Import in two steps: the file is checked first, and only a confirmed list is saved.
import { useState } from "react";
import {
  SalAjxCommitImport,
  SalAjxPreviewImport,
} from "~/Controller/Report/Aecc_Report";
import { AecButton } from "~/Gadgets/Common/Components/Button";
import { AecDialog } from "~/Gadgets/Common/Components/Dialog";
import { SalReadFileAsBase64 } from "~/Gadgets/Aecg_File";
import { SalFormatLabel } from "~/Gadgets/Aecg_Localization";
import type { LabelTable } from "~/Gadgets/Aecg_Localization";
import type { CreatedAccount, UserImportRow } from "~/Models/Report/Aecm_Report";

type AccountImportDialogProps = {
  hshLocalLabels: LabelTable;
  onClose: () => void;
  fncOnImported: () => void;
};

export function Aece_AccountImportDialog({
  hshLocalLabels,
  onClose,
  fncOnImported,
}: AccountImportDialogProps) {
  const [arrRows, setArrRows] = useState<UserImportRow[] | null>(null);
  const [arrCreated, setArrCreated] = useState<CreatedAccount[] | null>(null);
  const [bolBusy, setBolBusy] = useState(false);
  const [strError, setStrError] = useState("");
  const arrValidRows = arrRows?.filter((objRow) => objRow.arrErrors.length === 0) ?? [];

  async function runTask(fncTask: () => Promise<void>) {
    setBolBusy(true);
    setStrError("");
    try {
      await fncTask();
    } catch (ex) {
      setStrError(ex instanceof Error ? ex.message : String(ex));
    } finally {
      setBolBusy(false);
    }
  }

  async function handleChooseFile(objFile: File | undefined) {
    if (!objFile) return;
    setArrRows(null);
    await runTask(async () => {
      setArrRows(await SalAjxPreviewImport(await SalReadFileAsBase64(objFile)));
    });
  }

  async function handleCommit() {
    await runTask(async () => {
      setArrCreated(await SalAjxCommitImport(arrValidRows));
      fncOnImported();
    });
  }

  return (
    <AecDialog
      bolOpen
      strTitle={hshLocalLabels.RTXT_IMPORT}
      strSize="large"
      onClose={onClose}
      objFooter={
        <>
          <AecButton strVariant="secondary" onClick={onClose} disabled={bolBusy}>
            {arrCreated ? hshLocalLabels.RTXT_CLOSE : hshLocalLabels.RTXT_CANCEL}
          </AecButton>
          {arrCreated ? null : (
            <AecButton
              onClick={handleCommit}
              bolLoading={bolBusy}
              disabled={arrValidRows.length === 0}
            >
              {SalFormatLabel(hshLocalLabels.RTXT_IMPORT_CONFIRM, arrValidRows.length)}
            </AecButton>
          )}
        </>
      }
    >
      <div className="account-import">
        {strError ? (
          <p className="page__message page__message--error" role="alert">
            {strError}
          </p>
        ) : null}

        {arrCreated ? (
          <>
            <p role="status">{hshLocalLabels.RTXT_IMPORT_PASSWORDS}</p>
            <table>
              <tbody>
                {arrCreated.map((objAccount) => (
                  <tr key={objAccount.strEmail}>
                    <td>{objAccount.strEmail}</td>
                    <td>
                      <code>{objAccount.strPassword}</code>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        ) : (
          <>
            <p>{hshLocalLabels.RTXT_IMPORT_HINT}</p>
            <input
              type="file"
              accept=".xlsx"
              aria-label={hshLocalLabels.RTXT_IMPORT}
              disabled={bolBusy}
              onChange={(objEvent) => handleChooseFile(objEvent.target.files?.[0])}
            />
            {arrRows ? (
              <>
                <p role="status">
                  {SalFormatLabel(
                    hshLocalLabels.RTXT_IMPORT_SUMMARY,
                    arrValidRows.length,
                    arrRows.length - arrValidRows.length,
                  )}
                </p>
                <table>
                  <thead>
                    <tr>
                      <th scope="col">#</th>
                      <th scope="col">{hshLocalLabels.RTXT_COL_EMAIL}</th>
                      <th scope="col">{hshLocalLabels.RTXT_COL_FULL_NAME}</th>
                      <th scope="col">{hshLocalLabels.RTXT_IMPORT_CHECK}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {arrRows.map((objRow) => (
                      <tr key={objRow.intRowNumber}>
                        <td>{objRow.intRowNumber}</td>
                        <td>{objRow.strEmail}</td>
                        <td>{objRow.strFullName}</td>
                        <td>
                          {objRow.arrErrors.length === 0 ? (
                            "✓"
                          ) : (
                            <span className="account-import__error">
                              {objRow.arrErrors
                                .map((strKey) => hshLocalLabels[strKey] ?? strKey)
                                .join("; ")}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </>
            ) : null}
          </>
        )}
      </div>
    </AecDialog>
  );
}

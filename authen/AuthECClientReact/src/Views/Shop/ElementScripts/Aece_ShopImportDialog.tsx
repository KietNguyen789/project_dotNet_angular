// Import in two steps: the file is checked first, and only a confirmed list is saved.
import { useState } from "react";
import {
  getShopError,
  SalAjxCommitProducts,
  SalAjxGetProductTemplate,
  SalAjxPreviewProducts,
} from "~/Controller/Shop/Aecc_Shop";
import { AecButton } from "~/Gadgets/Common/Components/Button";
import { AecDialog } from "~/Gadgets/Common/Components/Dialog";
import { AecInput } from "~/Gadgets/Common/Components/Input";
import { SalDownloadBase64File, SalReadFileAsBase64 } from "~/Gadgets/Aecg_File";
import { SalFormatLabel } from "~/Gadgets/Aecg_Localization";
import type { LabelTable } from "~/Gadgets/Aecg_Localization";
import { formatPrice } from "~/Models/Shop/Aecm_Shop";
import type { ProductImportRow } from "~/Models/Shop/Aecm_ShopManage";

type ShopImportDialogProps = {
  hshLocalLabels: LabelTable;
  onClose: () => void;
  fncOnImported: (intCreated: number) => void;
};

export function Aece_ShopImportDialog({
  hshLocalLabels,
  onClose,
  fncOnImported,
}: ShopImportDialogProps) {
  const [strDefaultStock, setStrDefaultStock] = useState("10");
  const [objFile, setObjFile] = useState<File | null>(null);
  const [arrRows, setArrRows] = useState<ProductImportRow[] | null>(null);
  const [bolBusy, setBolBusy] = useState(false);
  const [strError, setStrError] = useState("");
  const arrValidRows = arrRows?.filter((objRow) => objRow.arrErrors.length === 0) ?? [];

  async function runTask(fncTask: () => Promise<void>) {
    setBolBusy(true);
    setStrError("");
    try {
      await fncTask();
    } catch (ex) {
      setStrError(getShopError(ex, hshLocalLabels));
    } finally {
      setBolBusy(false);
    }
  }

  function handleCheck() {
    if (!objFile) return;
    void runTask(async () => {
      setArrRows(
        await SalAjxPreviewProducts(await SalReadFileAsBase64(objFile), Number(strDefaultStock)),
      );
    });
  }

  function handleCommit() {
    void runTask(async () => {
      fncOnImported((await SalAjxCommitProducts(arrValidRows)).intCreated);
    });
  }

  function handleTemplate() {
    void runTask(async () => {
      const objTemplate = await SalAjxGetProductTemplate();
      SalDownloadBase64File(
        objTemplate.strContentBase64,
        objTemplate.strMimeType,
        objTemplate.strFileName,
      );
    });
  }

  return (
    <AecDialog
      bolOpen
      strTitle={hshLocalLabels.RTXT_SHOP_IMPORT}
      strSize="large"
      onClose={onClose}
      objFooter={
        <>
          <AecButton strVariant="secondary" onClick={onClose} disabled={bolBusy}>
            {hshLocalLabels.RTXT_SHOP_CANCEL}
          </AecButton>
          {arrRows ? (
            <AecButton
              onClick={handleCommit}
              bolLoading={bolBusy}
              disabled={arrValidRows.length === 0}
            >
              {SalFormatLabel(hshLocalLabels.RTXT_SHOP_IMPORT_CONFIRM, arrValidRows.length)}
            </AecButton>
          ) : (
            <AecButton onClick={handleCheck} bolLoading={bolBusy} disabled={!objFile}>
              {hshLocalLabels.RTXT_SHOP_IMPORT_CHECK}
            </AecButton>
          )}
        </>
      }
    >
      <div className="shop-import">
        {strError ? (
          <p className="page__message page__message--error" role="alert">
            {strError}
          </p>
        ) : null}
        <p>{hshLocalLabels.RTXT_SHOP_IMPORT_HINT}</p>
        <div>
          <AecButton strVariant="ghost" strSize="small" onClick={handleTemplate} disabled={bolBusy}>
            {hshLocalLabels.RTXT_SHOP_IMPORT_TEMPLATE}
          </AecButton>
        </div>
        <AecInput
          strLabel={hshLocalLabels.RTXT_SHOP_IMPORT_STOCK}
          type="number"
          min={0}
          value={strDefaultStock}
          disabled={bolBusy}
          onChange={(objEvent) => {
            setStrDefaultStock(objEvent.target.value);
            setArrRows(null);
          }}
        />
        <input
          type="file"
          accept=".xlsx"
          aria-label={hshLocalLabels.RTXT_SHOP_IMPORT}
          disabled={bolBusy}
          onChange={(objEvent) => {
            setObjFile(objEvent.target.files?.[0] ?? null);
            setArrRows(null);
          }}
        />
        {arrRows ? (
          <>
            <p role="status">
              {SalFormatLabel(
                hshLocalLabels.RTXT_SHOP_IMPORT_SUMMARY,
                arrValidRows.length,
                arrRows.length - arrValidRows.length,
              )}
            </p>
            <table>
              <thead>
                <tr>
                  <th scope="col">#</th>
                  <th scope="col">{hshLocalLabels.RTXT_SHOP_COL_NAME}</th>
                  <th scope="col">{hshLocalLabels.RTXT_SHOP_COL_PRICE}</th>
                  <th scope="col">{hshLocalLabels.RTXT_SHOP_COL_STOCK}</th>
                  <th scope="col">{hshLocalLabels.RTXT_SHOP_COL_POSTER}</th>
                  <th scope="col">{hshLocalLabels.RTXT_SHOP_COL_CHECK}</th>
                </tr>
              </thead>
              <tbody>
                {arrRows.map((objRow) => (
                  <tr key={objRow.intRowNumber}>
                    <td>{objRow.intRowNumber}</td>
                    <td>{objRow.strName}</td>
                    <td>{objRow.dblPrice > 0 ? formatPrice(objRow.dblPrice) : "—"}</td>
                    <td>{objRow.intStock >= 0 ? objRow.intStock : "—"}</td>
                    <td>{objRow.strPoster}</td>
                    <td>
                      {objRow.arrErrors.length === 0 ? (
                        "✓"
                      ) : (
                        <span className="shop-import__error">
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
      </div>
    </AecDialog>
  );
}

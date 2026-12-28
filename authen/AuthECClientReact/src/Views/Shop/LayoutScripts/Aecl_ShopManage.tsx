import { useCallback, useMemo, useState } from "react";
import { getShopError, SalAjxGetManagedProducts } from "~/Controller/Shop/Aecc_Shop";
import { AecButton } from "~/Gadgets/Common/Components/Button";
import { AecInput } from "~/Gadgets/Common/Components/Input";
import { AecTable } from "~/Gadgets/Common/Components/Table";
import type { CommonTableColumn } from "~/Gadgets/Common/Components/Table";
import { SalFormatLabel, SalGetLocalLabels } from "~/Gadgets/Aecg_Localization";
import { useDebounce } from "~/Gadgets/Aecg_UseDebounce";
import { useRequest } from "~/Gadgets/Aecg_UseRequest";
import { formatPrice } from "~/Models/Shop/Aecm_Shop";
import type { ProductDto } from "~/Models/Shop/Aecm_Shop";
import { buildEmptyProduct } from "~/Models/Shop/Aecm_ShopManage";
import type { ProductFormValues } from "~/Models/Shop/Aecm_ShopManage";
import { STR_SHOP_RESOURCE } from "~/Resources/Aecr_Shop";
import { Aece_ShopImportDialog } from "../ElementScripts/Aece_ShopImportDialog";
import { Aece_ShopProductDialog } from "../ElementScripts/Aece_ShopProductDialog";
import "../Styles/Aecs_Shop.less";

const INT_PAGE_SIZE = 10;

export function Aecl_ShopManage() {
  const hshLocalLabels = useMemo(() => SalGetLocalLabels(STR_SHOP_RESOURCE), []);
  const [strSearch, setStrSearch] = useState("");
  const [intPage, setIntPage] = useState(1);
  const [bolImportOpen, setBolImportOpen] = useState(false);
  const [objEditing, setObjEditing] = useState<ProductFormValues | null>(null);
  const [strNotice, setStrNotice] = useState("");
  const strDelayedSearch = useDebounce(strSearch.trim());
  const { objData, bolLoading, strError, fncReload } = useRequest(
    useCallback(
      () => SalAjxGetManagedProducts(strDelayedSearch, intPage, INT_PAGE_SIZE),
      [strDelayedSearch, intPage],
    ),
  );

  const arrColumns = useMemo<CommonTableColumn<ProductDto>[]>(
    () => [
      { strKey: "strName", strTitle: hshLocalLabels.RTXT_SHOP_COL_NAME },
      {
        strKey: "dblPrice",
        strTitle: hshLocalLabels.RTXT_SHOP_COL_PRICE,
        renderCell: (objRow) => formatPrice(objRow.dblPrice),
      },
      { strKey: "intStock", strTitle: hshLocalLabels.RTXT_SHOP_COL_STOCK },
      { strKey: "strPoster", strTitle: hshLocalLabels.RTXT_SHOP_COL_POSTER },
      {
        strKey: "bolIsActive",
        strTitle: hshLocalLabels.RTXT_SHOP_COL_STATUS,
        renderCell: (objRow) =>
          objRow.bolIsActive ? hshLocalLabels.RTXT_SHOP_SHOWN : hshLocalLabels.RTXT_SHOP_HIDDEN,
      },
    ],
    [hshLocalLabels],
  );

  function handleDone(strMessage: string) {
    setBolImportOpen(false);
    setObjEditing(null);
    setStrNotice(strMessage);
    fncReload();
  }

  return (
    <div className="page">
      <header className="page__header">
        <div>
          <h1 className="page__title">{hshLocalLabels.RTXT_SHOP_MANAGE_TITLE}</h1>
          <p>{hshLocalLabels.RTXT_SHOP_MANAGE_DESC}</p>
        </div>
        <div className="page__actions">
          <AecButton strVariant="secondary" onClick={() => setBolImportOpen(true)}>
            {hshLocalLabels.RTXT_SHOP_IMPORT}
          </AecButton>
          <AecButton onClick={() => setObjEditing(buildEmptyProduct())}>
            {hshLocalLabels.RTXT_SHOP_ADD}
          </AecButton>
        </div>
      </header>
      {strNotice ? (
        <p className="page__message" role="status">
          {strNotice}
        </p>
      ) : null}
      {strError ? (
        <p className="page__message page__message--error" role="alert">
          {getShopError(strError, hshLocalLabels)}
        </p>
      ) : null}
      <div className="panel">
        <div className="shop-search">
          <AecInput
            type="search"
            aria-label={hshLocalLabels.RTXT_SHOP_SEARCH}
            placeholder={hshLocalLabels.RTXT_SHOP_SEARCH}
            value={strSearch}
            onChange={(objEvent) => {
              setStrSearch(objEvent.target.value);
              setIntPage(1);
            }}
          />
        </div>
        <div className="common-table">
          <AecTable
            // The table keeps its own page number; a new search starts at page 1 again.
            key={strDelayedSearch}
            arrRows={objData?.data ?? []}
            arrColumns={arrColumns}
            actionArrBtn={["edit"]}
            strActionTitle={hshLocalLabels.RTXT_SHOP_COL_ACTION}
            hshActionLabels={{ edit: hshLocalLabels.RTXT_SHOP_EDIT }}
            intTotalRows={objData?.total ?? 0}
            intPageSize={INT_PAGE_SIZE}
            strRowKey="intId"
            bolLoading={bolLoading && !objData}
            strLoadingText={hshLocalLabels.RTXT_SHOP_LOADING}
            strEmptyText={hshLocalLabels.RTXT_SHOP_EMPTY}
            onChangePage={setIntPage}
            fncOnAction={(_strAction, objRow) => setObjEditing(objRow)}
          />
        </div>
      </div>
      {bolImportOpen ? (
        <Aece_ShopImportDialog
          hshLocalLabels={hshLocalLabels}
          onClose={() => setBolImportOpen(false)}
          fncOnImported={(intCreated) =>
            handleDone(SalFormatLabel(hshLocalLabels.RTXT_SHOP_IMPORT_DONE, intCreated))
          }
        />
      ) : null}
      {objEditing ? (
        <Aece_ShopProductDialog
          objProduct={objEditing}
          hshLocalLabels={hshLocalLabels}
          onClose={() => setObjEditing(null)}
          fncOnSaved={(strName) =>
            handleDone(SalFormatLabel(hshLocalLabels.RTXT_SHOP_SAVED, strName))
          }
        />
      ) : null}
    </div>
  );
}

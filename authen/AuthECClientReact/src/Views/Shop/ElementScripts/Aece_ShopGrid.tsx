import { useCallback, useState } from "react";
import { Link } from "react-router-dom";
import { getShopError, SalAjxGetProductPage } from "~/Controller/Shop/Aecc_Shop";
import { AecButton } from "~/Gadgets/Common/Components/Button";
import { SalFormatLabel } from "~/Gadgets/Aecg_Localization";
import type { LabelTable } from "~/Gadgets/Aecg_Localization";
import { useRequest } from "~/Gadgets/Aecg_UseRequest";
import { formatPrice } from "~/Models/Shop/Aecm_Shop";
import type { ProductPage } from "~/Models/Shop/Aecm_Shop";
import { Aece_ShopImage } from "./Aece_ShopImage";

type ShopGridProps = { strSearch: string; hshLocalLabels: LabelTable };

// The first page loads by itself, the next ones when the customer asks for them.
// Give it a key with the search text, so a new search starts from the beginning.
export function Aece_ShopGrid({ strSearch, hshLocalLabels }: ShopGridProps) {
  const { objData, bolLoading, strError } = useRequest(
    useCallback(() => SalAjxGetProductPage(strSearch), [strSearch]),
  );
  const [arrMorePages, setArrMorePages] = useState<ProductPage[]>([]);
  const [bolLoadingMore, setBolLoadingMore] = useState(false);
  const [strMoreError, setStrMoreError] = useState("");

  const arrPages = objData ? [objData, ...arrMorePages] : [];
  const arrProducts = arrPages.flatMap((objPage) => objPage.arrRows);
  const intNextId = arrPages.at(-1)?.intNextId ?? null;
  const strShownError = strError || strMoreError;

  async function handleMore() {
    setBolLoadingMore(true);
    setStrMoreError("");
    try {
      const objPage = await SalAjxGetProductPage(strSearch, intNextId);
      setArrMorePages((arrPrevious) => [...arrPrevious, objPage]);
    } catch (ex) {
      setStrMoreError(ex instanceof Error ? ex.message : String(ex));
    } finally {
      setBolLoadingMore(false);
    }
  }

  return (
    <>
      {strShownError ? (
        <p className="page__message page__message--error" role="alert">
          {getShopError(strShownError, hshLocalLabels)}
        </p>
      ) : null}
      {bolLoading ? <p role="status">{hshLocalLabels.RTXT_SHOP_LOADING}</p> : null}
      {objData && arrProducts.length === 0 ? <p>{hshLocalLabels.RTXT_SHOP_EMPTY}</p> : null}
      <div className="shop-grid">
        {arrProducts.map((objProduct) => (
          <Link key={objProduct.intId} to={`/shop/${objProduct.intId}`} className="shop-card">
            <Aece_ShopImage strUrl={objProduct.strImageUrl} strName={objProduct.strName} />
            <strong>{objProduct.strName}</strong>
            <span className="shop-price">{formatPrice(objProduct.dblPrice)}</span>
            <small>
              {objProduct.intStock > 0
                ? SalFormatLabel(hshLocalLabels.RTXT_SHOP_IN_STOCK, objProduct.intStock)
                : hshLocalLabels.RTXT_SHOP_SOLD_OUT}
              {" · "}
              {objProduct.strPoster}
            </small>
          </Link>
        ))}
      </div>
      {intNextId !== null ? (
        <div className="shop-more">
          <AecButton strVariant="secondary" bolLoading={bolLoadingMore} onClick={handleMore}>
            {hshLocalLabels.RTXT_SHOP_MORE}
          </AecButton>
        </div>
      ) : null}
    </>
  );
}

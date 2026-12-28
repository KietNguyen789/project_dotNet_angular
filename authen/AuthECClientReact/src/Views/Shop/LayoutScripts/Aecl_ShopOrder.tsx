import { useCallback, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getShopError, SalAjxGetOrder, SalAjxPayOrder } from "~/Controller/Shop/Aecc_Shop";
import { SalFormatLabel, SalGetLocalLabels } from "~/Gadgets/Aecg_Localization";
import { useRequest } from "~/Gadgets/Aecg_UseRequest";
import { formatPrice } from "~/Models/Shop/Aecm_Shop";
import { isOrderComplete } from "~/Models/Shop/Aecm_ShopOrder";
import type { PaymentMethod } from "~/Models/Shop/Aecm_ShopOrder";
import { STR_SHOP_RESOURCE } from "~/Resources/Aecr_Shop";
import { Aece_ShopImage } from "../ElementScripts/Aece_ShopImage";
import { Aece_ShopPaymentForm } from "../ElementScripts/Aece_ShopPaymentForm";
import "../Styles/Aecs_Shop.less";

// One order: payment while it is open, the confirmation once it is paid.
export function Aecl_ShopOrder() {
  const hshLocalLabels = useMemo(() => SalGetLocalLabels(STR_SHOP_RESOURCE), []);
  const strId = useParams().id ?? "";
  const { objData, strError, fncReload } = useRequest(
    useCallback(() => SalAjxGetOrder(strId), [strId]),
  );
  const [bolPaying, setBolPaying] = useState(false);
  const [strPayError, setStrPayError] = useState("");
  const strShownError = strPayError || strError;

  async function handlePay(strMethod: PaymentMethod, bolSimulateFailure: boolean) {
    setBolPaying(true);
    setStrPayError("");
    try {
      await SalAjxPayOrder(Number(strId), strMethod, bolSimulateFailure);
    } catch (ex) {
      setStrPayError(getShopError(ex, hshLocalLabels));
    } finally {
      // The server decides the status, also after an error (expired, already paid...).
      setBolPaying(false);
      fncReload();
    }
  }

  return (
    <div className="page">
      <Link to="/orders" className="shop-back">
        {hshLocalLabels.RTXT_SHOP_MY_ORDERS}
      </Link>
      {objData && isOrderComplete(objData.strStatus) ? (
        <section className="panel shop-success" role="status">
          <span className="shop-success__icon" aria-hidden="true">
            ✓
          </span>
          <h1 className="page__title">
            {objData.strStatus === "paid"
              ? hshLocalLabels.RTXT_SHOP_PAID_TITLE
              : hshLocalLabels.RTXT_SHOP_CONFIRMED_TITLE}
          </h1>
          <p>
            {SalFormatLabel(
              objData.strStatus === "paid"
                ? hshLocalLabels.RTXT_SHOP_PAID_DESC
                : hshLocalLabels.RTXT_SHOP_CONFIRMED_DESC,
              objData.intId,
              formatPrice(objData.dblTotal),
            )}
          </p>
          <Link to="/shop">{hshLocalLabels.RTXT_SHOP_CONTINUE}</Link>
        </section>
      ) : null}
      {strShownError ? (
        <p className="page__message page__message--error" role="alert">
          {getShopError(strShownError, hshLocalLabels)}
        </p>
      ) : null}
      {objData ? (
        <section className="panel">
          <h2 className="panel__title">
            {SalFormatLabel(hshLocalLabels.RTXT_SHOP_ORDER_TITLE, objData.intId)}
            {" · "}
            {hshLocalLabels[`RTXT_SHOP_STATUS_${objData.strStatus.toUpperCase()}`]}
          </h2>
          <ul className="shop-lines">
            {objData.arrLines.map((objLine) => (
              <li key={objLine.intProductId}>
                <Aece_ShopImage strUrl={objLine.strImageUrl} strName={objLine.strName} />
                <span>{objLine.strName}</span>
                <span>
                  {objLine.intQuantity} × {formatPrice(objLine.dblPrice)}
                </span>
              </li>
            ))}
          </ul>
          <p className="shop-lines__total">
            {hshLocalLabels.RTXT_SHOP_TOTAL}:{" "}
            <strong className="shop-price">{formatPrice(objData.dblTotal)}</strong>
          </p>
        </section>
      ) : null}
      {objData?.strStatus === "pending" ? (
        <Aece_ShopPaymentForm
          objOrder={objData}
          bolBusy={bolPaying}
          hshLocalLabels={hshLocalLabels}
          fncOnPay={handlePay}
        />
      ) : null}
    </div>
  );
}

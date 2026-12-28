import { useMemo } from "react";
import { Link } from "react-router-dom";
import { getShopError, SalAjxGetMyOrders } from "~/Controller/Shop/Aecc_Shop";
import { SalFormatLabel, SalGetLocalLabels } from "~/Gadgets/Aecg_Localization";
import { useRequest } from "~/Gadgets/Aecg_UseRequest";
import { formatPrice } from "~/Models/Shop/Aecm_Shop";
import { formatDateTime } from "~/Models/Shop/Aecm_ShopOrder";
import { STR_SHOP_RESOURCE } from "~/Resources/Aecr_Shop";
import "../Styles/Aecs_Shop.less";

export function Aecl_ShopOrders() {
  const hshLocalLabels = useMemo(() => SalGetLocalLabels(STR_SHOP_RESOURCE), []);
  const { objData, strError } = useRequest(SalAjxGetMyOrders);

  return (
    <div className="page">
      <header className="page__header">
        <div>
          <h1 className="page__title">{hshLocalLabels.RTXT_SHOP_MY_ORDERS}</h1>
          <p>{hshLocalLabels.RTXT_SHOP_MY_ORDERS_DESC}</p>
        </div>
      </header>
      {strError ? (
        <p className="page__message page__message--error" role="alert">
          {getShopError(strError, hshLocalLabels)}
        </p>
      ) : null}
      {objData?.length === 0 ? <p>{hshLocalLabels.RTXT_SHOP_NO_ORDERS}</p> : null}
      <ul className="shop-orders">
        {objData?.map((objOrder) => (
          <li key={objOrder.intId}>
            <Link to={`/orders/${objOrder.intId}`} className="panel shop-orders__item">
              <span>
                <strong>
                  {SalFormatLabel(hshLocalLabels.RTXT_SHOP_ORDER_TITLE, objOrder.intId)}
                </strong>
                <small>{formatDateTime(objOrder.strCreatedAt)}</small>
              </span>
              <span>{objOrder.arrLines.map((objLine) => objLine.strName).join(", ")}</span>
              <span className="shop-price">{formatPrice(objOrder.dblTotal)}</span>
              <span>{hshLocalLabels[`RTXT_SHOP_STATUS_${objOrder.strStatus.toUpperCase()}`]}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

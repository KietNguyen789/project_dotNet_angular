import { useCallback, useMemo } from "react";
import { Link, useParams } from "react-router-dom";
import { getShopError, SalAjxGetProduct } from "~/Controller/Shop/Aecc_Shop";
import { SalFormatLabel, SalGetLocalLabels } from "~/Gadgets/Aecg_Localization";
import { useAppSelector } from "~/Gadgets/Aecg_Store";
import { useRequest } from "~/Gadgets/Aecg_UseRequest";
import { formatPrice } from "~/Models/Shop/Aecm_Shop";
import { STR_SHOP_RESOURCE } from "~/Resources/Aecr_Shop";
import { selectHasPermission } from "~/Store/Permission/Aecu_PermissionSelector";
import { Aece_ShopBuyForm } from "../ElementScripts/Aece_ShopBuyForm";
import { Aece_ShopImage } from "../ElementScripts/Aece_ShopImage";
import "../Styles/Aecs_Shop.less";

export function Aecl_ShopDetail() {
  const hshLocalLabels = useMemo(() => SalGetLocalLabels(STR_SHOP_RESOURCE), []);
  const strId = useParams().id ?? "";
  const bolCanBuy = useAppSelector(selectHasPermission("order.create"));
  const { objData, strError, fncReload } = useRequest(
    useCallback(() => SalAjxGetProduct(strId), [strId]),
  );

  return (
    <div className="page">
      <Link to="/shop" className="shop-back">
        {hshLocalLabels.RTXT_SHOP_BACK}
      </Link>
      {strError ? (
        <p className="page__message page__message--error" role="alert">
          {getShopError(strError, hshLocalLabels)}
        </p>
      ) : null}
      {objData ? (
        <article className="panel shop-detail">
          <Aece_ShopImage strUrl={objData.strImageUrl} strName={objData.strName} />
          <div className="shop-detail__info">
            <h1 className="page__title">{objData.strName}</h1>
            <p className="shop-price shop-price--large">{formatPrice(objData.dblPrice)}</p>
            <p>
              {SalFormatLabel(hshLocalLabels.RTXT_SHOP_POSTED_BY, objData.strPoster)}
              {" · "}
              {SalFormatLabel(hshLocalLabels.RTXT_SHOP_IN_STOCK, objData.intStock)}
            </p>
            <p className="shop-detail__description">{objData.strDescription}</p>
            {bolCanBuy ? (
              <Aece_ShopBuyForm
                objProduct={objData}
                hshLocalLabels={hshLocalLabels}
                fncOnRefused={fncReload}
              />
            ) : null}
          </div>
        </article>
      ) : null}
    </div>
  );
}

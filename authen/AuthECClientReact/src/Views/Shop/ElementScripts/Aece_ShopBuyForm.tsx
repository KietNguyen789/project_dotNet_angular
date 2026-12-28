import { useState } from "react";
import type { FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { getShopError, SalAjxCreateOrder } from "~/Controller/Shop/Aecc_Shop";
import { AecButton } from "~/Gadgets/Common/Components/Button";
import { AecInput } from "~/Gadgets/Common/Components/Input";
import type { LabelTable } from "~/Gadgets/Aecg_Localization";
import { clampQuantity, formatPrice, INT_MAX_QUANTITY } from "~/Models/Shop/Aecm_Shop";
import type { ProductDto } from "~/Models/Shop/Aecm_Shop";

type ShopBuyFormProps = {
  objProduct: ProductDto;
  hshLocalLabels: LabelTable;
  // The stock on screen is out of date.
  fncOnRefused: () => void;
};

export function Aece_ShopBuyForm({ objProduct, hshLocalLabels, fncOnRefused }: ShopBuyFormProps) {
  const fncNavigate = useNavigate();
  const [strQuantity, setStrQuantity] = useState("1");
  // One key per intended purchase: another quantity is another purchase.
  const [strRequestKey, setStrRequestKey] = useState(() => crypto.randomUUID());
  const [bolBusy, setBolBusy] = useState(false);
  const [strError, setStrError] = useState("");
  const intQuantity = clampQuantity(Number(strQuantity), objProduct.intStock);

  function handleQuantity(strValue: string) {
    setStrQuantity(strValue);
    setStrRequestKey(crypto.randomUUID());
  }

  async function handleSubmit(objEvent: FormEvent<HTMLFormElement>) {
    objEvent.preventDefault();
    setBolBusy(true);
    setStrError("");
    try {
      const intOrderId = await SalAjxCreateOrder(strRequestKey, [
        { intProductId: objProduct.intId, intQuantity },
      ]);
      fncNavigate(`/orders/${intOrderId}`);
    } catch (ex) {
      setStrError(getShopError(ex, hshLocalLabels));
      setBolBusy(false);
      fncOnRefused();
    }
  }

  return (
    <form className="shop-buy" onSubmit={handleSubmit}>
      <AecInput
        strLabel={hshLocalLabels.RTXT_SHOP_QUANTITY}
        type="number"
        min={1}
        max={Math.min(objProduct.intStock, INT_MAX_QUANTITY)}
        value={strQuantity}
        disabled={bolBusy || objProduct.intStock === 0}
        onChange={(objEvent) => handleQuantity(objEvent.target.value)}
        onBlur={() => setStrQuantity(String(intQuantity))}
      />
      <p>
        {hshLocalLabels.RTXT_SHOP_TOTAL}:{" "}
        <strong className="shop-price">{formatPrice(objProduct.dblPrice * intQuantity)}</strong>
      </p>
      <AecButton
        type="submit"
        strSize="large"
        bolLoading={bolBusy}
        disabled={objProduct.intStock === 0}
      >
        {objProduct.intStock === 0
          ? hshLocalLabels.RTXT_SHOP_SOLD_OUT
          : hshLocalLabels.RTXT_SHOP_BUY}
      </AecButton>
      {strError ? (
        <p className="page__message page__message--error" role="alert">
          {strError}
        </p>
      ) : null}
    </form>
  );
}

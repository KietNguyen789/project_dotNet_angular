import { useState } from "react";
import type { FormEvent } from "react";
import { AecButton } from "~/Gadgets/Common/Components/Button";
import { SalFormatLabel } from "~/Gadgets/Aecg_Localization";
import type { LabelTable } from "~/Gadgets/Aecg_Localization";
import { arrPaymentMethods, formatDateTime } from "~/Models/Shop/Aecm_ShopOrder";
import type { OrderDto, PaymentMethod } from "~/Models/Shop/Aecm_ShopOrder";

type ShopPaymentFormProps = {
  objOrder: OrderDto;
  bolBusy: boolean;
  hshLocalLabels: LabelTable;
  fncOnPay: (strMethod: PaymentMethod, bolSimulateFailure: boolean) => void;
};

export function Aece_ShopPaymentForm({
  objOrder,
  bolBusy,
  hshLocalLabels,
  fncOnPay,
}: ShopPaymentFormProps) {
  const [strMethod, setStrMethod] = useState<PaymentMethod>("cod");
  const [bolSimulateFailure, setBolSimulateFailure] = useState(false);
  const bolSimulated = strMethod !== "cod";

  function handleSubmit(objEvent: FormEvent<HTMLFormElement>) {
    objEvent.preventDefault();
    fncOnPay(strMethod, bolSimulated && bolSimulateFailure);
  }

  return (
    <form className="panel shop-payment" onSubmit={handleSubmit}>
      <fieldset disabled={bolBusy}>
        <legend className="panel__title">{hshLocalLabels.RTXT_SHOP_PAY_METHOD}</legend>
        {arrPaymentMethods.map((strItem) => (
          <label key={strItem} className="shop-payment__option">
            <input
              type="radio"
              name="paymentmethod"
              value={strItem}
              checked={strMethod === strItem}
              onChange={() => setStrMethod(strItem)}
            />
            {hshLocalLabels[`RTXT_SHOP_PAY_${strItem.toUpperCase()}`]}
          </label>
        ))}
        {bolSimulated ? (
          <div className="shop-payment__simulation">
            <p>{hshLocalLabels.RTXT_SHOP_PAY_SIMULATED}</p>
            <label className="shop-payment__option">
              <input
                type="checkbox"
                checked={bolSimulateFailure}
                onChange={(objEvent) => setBolSimulateFailure(objEvent.target.checked)}
              />
              {hshLocalLabels.RTXT_SHOP_PAY_FAIL}
            </label>
          </div>
        ) : null}
      </fieldset>
      <p>
        {SalFormatLabel(
          hshLocalLabels.RTXT_SHOP_RESERVED_UNTIL,
          formatDateTime(objOrder.strExpiresAt),
        )}
      </p>
      <AecButton type="submit" strSize="large" bolLoading={bolBusy}>
        {bolSimulated ? hshLocalLabels.RTXT_SHOP_PAY : hshLocalLabels.RTXT_SHOP_PLACE_ORDER}
      </AecButton>
    </form>
  );
}

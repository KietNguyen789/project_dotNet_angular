import { useId, useState } from "react";
import type { FormEvent } from "react";
import { getShopError, SalAjxSaveProduct } from "~/Controller/Shop/Aecc_Shop";
import { AecButton } from "~/Gadgets/Common/Components/Button";
import { AecDialog } from "~/Gadgets/Common/Components/Dialog";
import { AecInput } from "~/Gadgets/Common/Components/Input";
import type { LabelTable } from "~/Gadgets/Aecg_Localization";
import type { ProductFormValues } from "~/Models/Shop/Aecm_ShopManage";

type ShopProductDialogProps = {
  objProduct: ProductFormValues;
  hshLocalLabels: LabelTable;
  onClose: () => void;
  fncOnSaved: (strName: string) => void;
};

export function Aece_ShopProductDialog({
  objProduct,
  hshLocalLabels,
  onClose,
  fncOnSaved,
}: ShopProductDialogProps) {
  const strFormId = useId();
  const [objValues, setObjValues] = useState(objProduct);
  const [bolBusy, setBolBusy] = useState(false);
  const [strError, setStrError] = useState("");

  function handleChange(objChange: Partial<ProductFormValues>) {
    setObjValues((objPrevious) => ({ ...objPrevious, ...objChange }));
  }

  async function handleSubmit(objEvent: FormEvent<HTMLFormElement>) {
    objEvent.preventDefault();
    setBolBusy(true);
    setStrError("");
    try {
      await SalAjxSaveProduct(objValues);
      fncOnSaved(objValues.strName);
    } catch (ex) {
      setStrError(getShopError(ex, hshLocalLabels));
      setBolBusy(false);
    }
  }

  return (
    <AecDialog
      bolOpen
      strTitle={
        objProduct.intId === 0 ? hshLocalLabels.RTXT_SHOP_ADD : hshLocalLabels.RTXT_SHOP_EDIT
      }
      onClose={onClose}
      objFooter={
        <>
          <AecButton strVariant="secondary" onClick={onClose} disabled={bolBusy}>
            {hshLocalLabels.RTXT_SHOP_CANCEL}
          </AecButton>
          <AecButton type="submit" form={strFormId} bolLoading={bolBusy}>
            {hshLocalLabels.RTXT_SHOP_SAVE}
          </AecButton>
        </>
      }
    >
      <form id={strFormId} className="shop-form" onSubmit={handleSubmit}>
        {strError ? (
          <p className="page__message page__message--error" role="alert">
            {strError}
          </p>
        ) : null}
        <AecInput
          strLabel={hshLocalLabels.RTXT_SHOP_COL_NAME}
          required
          maxLength={200}
          value={objValues.strName}
          onChange={(objEvent) => handleChange({ strName: objEvent.target.value })}
        />
        <AecInput
          strLabel={hshLocalLabels.RTXT_SHOP_COL_DESC}
          type="textarea"
          maxLength={4000}
          value={objValues.strDescription}
          onChange={(objEvent) => handleChange({ strDescription: objEvent.target.value })}
        />
        <AecInput
          strLabel={hshLocalLabels.RTXT_SHOP_COL_PRICE}
          type="number"
          required
          min={1}
          step={1}
          value={objValues.dblPrice || ""}
          onChange={(objEvent) => handleChange({ dblPrice: Number(objEvent.target.value) })}
        />
        <AecInput
          strLabel={hshLocalLabels.RTXT_SHOP_COL_STOCK}
          type="number"
          required
          min={0}
          step={1}
          value={objValues.intStock}
          onChange={(objEvent) => handleChange({ intStock: Number(objEvent.target.value) })}
        />
        <AecInput
          strLabel={hshLocalLabels.RTXT_SHOP_COL_IMAGE}
          type="url"
          placeholder="https://"
          value={objValues.strImageUrl}
          onChange={(objEvent) => handleChange({ strImageUrl: objEvent.target.value })}
        />
        <AecInput
          strLabel={hshLocalLabels.RTXT_SHOP_COL_POSTER}
          maxLength={200}
          placeholder={hshLocalLabels.RTXT_SHOP_POSTER_HINT}
          value={objValues.strPoster}
          onChange={(objEvent) => handleChange({ strPoster: objEvent.target.value })}
        />
        {objProduct.intId === 0 ? null : (
          <label className="shop-payment__option">
            <input
              type="checkbox"
              checked={objValues.bolIsActive}
              onChange={(objEvent) => handleChange({ bolIsActive: objEvent.target.checked })}
            />
            {hshLocalLabels.RTXT_SHOP_VISIBLE}
          </label>
        )}
      </form>
    </AecDialog>
  );
}

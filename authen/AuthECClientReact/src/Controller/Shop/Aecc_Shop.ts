import type { LabelTable } from "~/Gadgets/Aecg_Localization";
import { http } from "~/Gadgets/Common/Aceg_Api";
import type { PagedResult } from "~/Models/Account/Aecm_Account";
import type { JobFileDto } from "~/Models/Report/Aecm_Report";
import type { ProductDto, ProductPage } from "~/Models/Shop/Aecm_Shop";
import type {
  ProductFormValues,
  ProductImportResult,
  ProductImportRow,
} from "~/Models/Shop/Aecm_ShopManage";
import type { OrderDto, OrderLineRequest, PaymentMethod } from "~/Models/Shop/Aecm_ShopOrder";

// The shop API answers an error with a resource key, shown here in the user's language.
export function getShopError(ex: unknown, hshLocalLabels: LabelTable): string {
  const strMessage = ex instanceof Error ? ex.message : String(ex);
  const strKey = /RTXT_[A-Z_]+/.exec(strMessage)?.[0];
  return (strKey && hshLocalLabels[strKey]) || strMessage;
}

// ── Storefront ──────────────────────────────────────────────────────────────

export async function SalAjxGetProductPage(
  strSearch: string,
  intBeforeId: number | null = null,
): Promise<ProductPage> {
  const objParams = new URLSearchParams();
  if (strSearch) objParams.set("search", strSearch);
  if (intBeforeId !== null) objParams.set("beforeId", String(intBeforeId));
  return await http<ProductPage>(`/shop_product.ctr/get_list?${objParams}`);
}

export async function SalAjxGetProduct(strId: string): Promise<ProductDto> {
  return await http<ProductDto>(`/shop_product.ctr/get_detail?${new URLSearchParams({ id: strId })}`);
}

// ── Orders ──────────────────────────────────────────────────────────────────

// The same request key always gives the same order, so a repeated click buys once.
export async function SalAjxCreateOrder(
  strRequestKey: string,
  arrLines: OrderLineRequest[],
): Promise<number> {
  const objResult = await http<{ intId: number }>("/shop_order.ctr/create_order", {
    method: "POST",
    body: JSON.stringify({ strRequestKey, arrLines }),
  });
  return objResult.intId;
}

export async function SalAjxGetMyOrders(): Promise<OrderDto[]> {
  return await http<OrderDto[]>("/shop_order.ctr/get_my_orders");
}

export async function SalAjxGetOrder(strId: string): Promise<OrderDto> {
  return await http<OrderDto>(`/shop_order.ctr/get_order?${new URLSearchParams({ id: strId })}`);
}

export async function SalAjxPayOrder(
  intId: number,
  strMethod: PaymentMethod,
  bolSimulateFailure: boolean,
): Promise<OrderDto> {
  const objParams = new URLSearchParams({ id: String(intId) });
  return await http<OrderDto>(`/shop_order.ctr/pay_order?${objParams}`, {
    method: "POST",
    body: JSON.stringify({ strMethod, bolSimulateFailure }),
  });
}

// ── Management ──────────────────────────────────────────────────────────────

export async function SalAjxGetManagedProducts(
  strSearch: string,
  intPage: number,
  intPageSize: number,
): Promise<PagedResult<ProductDto>> {
  const objParams = new URLSearchParams({ page: String(intPage), pageSize: String(intPageSize) });
  if (strSearch) objParams.set("search", strSearch);
  return await http<PagedResult<ProductDto>>(`/shop_product.ctr/get_managed_list?${objParams}`);
}

export async function SalAjxSaveProduct(objValues: ProductFormValues): Promise<void> {
  await http("/shop_product.ctr/save_product", {
    method: "POST",
    body: JSON.stringify(objValues),
  });
}

export async function SalAjxGetProductTemplate(): Promise<JobFileDto> {
  return await http<JobFileDto>("/shop_product.ctr/get_import_template");
}

export async function SalAjxPreviewProducts(
  strContentBase64: string,
  intDefaultStock: number,
): Promise<ProductImportRow[]> {
  return await http<ProductImportRow[]>("/shop_product.ctr/preview_import", {
    method: "POST",
    body: JSON.stringify({ strContentBase64, intDefaultStock }),
  });
}

export async function SalAjxCommitProducts(
  arrRows: ProductImportRow[],
): Promise<ProductImportResult> {
  return await http<ProductImportResult>("/shop_product.ctr/commit_import", {
    method: "POST",
    body: JSON.stringify({ arrRows }),
  });
}

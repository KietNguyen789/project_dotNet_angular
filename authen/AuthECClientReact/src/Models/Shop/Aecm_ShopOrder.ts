export type OrderStatus = "pending" | "paying" | "paid" | "confirmed" | "expired";
export type PaymentMethod = "cod" | "bank" | "card";

export const arrPaymentMethods: PaymentMethod[] = ["cod", "bank", "card"];

export interface OrderLineDto {
  intProductId: number;
  strName: string;
  strImageUrl: string;
  dblPrice: number;
  intQuantity: number;
}

export interface OrderDto {
  intId: number;
  strStatus: OrderStatus;
  dblTotal: number;
  strPaymentMethod: PaymentMethod | "";
  strCreatedAt: string;
  strExpiresAt: string;
  arrLines: OrderLineDto[];
}

export interface OrderLineRequest {
  intProductId: number;
  intQuantity: number;
}

export function isOrderComplete(strStatus: OrderStatus): boolean {
  return strStatus === "paid" || strStatus === "confirmed";
}

export function formatDateTime(strValue: string): string {
  return new Date(strValue).toLocaleString();
}

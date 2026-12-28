// Mirrors authen.shop.data ProductDto / ProductPage.
export interface ProductDto {
  intId: number;
  strName: string;
  strDescription: string;
  dblPrice: number;
  strImageUrl: string;
  strPoster: string;
  intStock: number;
  bolIsActive: boolean;
  intVersion: number;
}

export interface ProductPage {
  arrRows: ProductDto[];
  // Where the next page starts; null = no more products.
  intNextId: number | null;
}

export const INT_MAX_QUANTITY = 100;

export function formatPrice(dblPrice: number): string {
  return new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(dblPrice);
}

// Keeps a typed quantity between 1 and what can be bought.
export function clampQuantity(intQuantity: number, intStock: number): number {
  const intMax = Math.min(intStock, INT_MAX_QUANTITY);
  return Math.max(1, Math.min(intMax, Math.trunc(intQuantity) || 1));
}

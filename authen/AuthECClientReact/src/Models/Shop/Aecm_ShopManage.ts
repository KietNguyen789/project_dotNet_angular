import type { ProductDto } from "./Aecm_Shop";

// Values of the product form; intId 0 = a new product.
export type ProductFormValues = ProductDto;

export interface ProductImportRow {
  intRowNumber: number;
  strName: string;
  strDescription: string;
  dblPrice: number;
  strImageUrl: string;
  strPoster: string;
  intStock: number;
  // Resource keys of the Shop module; empty = the row can be imported.
  arrErrors: string[];
}

export interface ProductImportResult {
  intCreated: number;
}

export function buildEmptyProduct(): ProductFormValues {
  return {
    intId: 0,
    strName: "",
    strDescription: "",
    dblPrice: 0,
    strImageUrl: "",
    strPoster: "",
    intStock: 0,
    bolIsActive: true,
    intVersion: 0,
  };
}

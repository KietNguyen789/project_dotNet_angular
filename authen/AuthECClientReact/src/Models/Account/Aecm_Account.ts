// Models/Account/Aecm_Account.ts
export interface AccountDto {
  id: number;
  userName: string;
  email: string;
  password: string;
  gender: number;
  phone_number: string;
  fullName: string;
  date_of_birth: Date;
  role: string;
  Info: string;
  isActive: boolean;
}

export interface AccountState {
  objAccount: AccountDto | null;
  arrAccountRows: AccountDto[];
  intTotalRows: number;
  strStatus: "idle" | "loading" | "failed";
  strError: string | null;
}

export interface AccountListResult {
  arrRows: AccountDto[];
  intTotalRows: number;
}

export type PagedResult<T> = {
  total: number;
  data: T[];
  page: number;
  pageSize: number;
  totalPages: number;
};

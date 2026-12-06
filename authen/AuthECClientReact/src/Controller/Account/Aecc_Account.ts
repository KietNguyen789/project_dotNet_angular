import type {
  AccountDto,
  PagedResult,
} from "../../Models/Account/Aecm_Account";
import { http } from "~/Gadgets/Common/Aceg_Api";

export async function SalAjxGetAccountList(
  search?: string,
  page = 1,
  pageSize = 10,
): Promise<PagedResult<AccountDto>> {
  const params = new URLSearchParams({
    page: String(page),
    pageSize: String(pageSize),
  });
  if (search) params.append("search", search);

  return await http<PagedResult<AccountDto>>(
    `/sys_user.ctr/getListUse?${params}`,
  );
}

export async function SalAjxGetAccount(email: string): Promise<AccountDto> {
  const params = new URLSearchParams({
    email: String(email),
  });
  return await http<AccountDto>(`/sys_user.ctr/getElementById?${params}`);
}

import { http } from "~/Gadgets/Common/Aceg_Api";
import type { PagedResult } from "~/Models/Account/Aecm_Account";
import type { AuditLogDto } from "~/Models/Audit/Aecm_Audit";

export async function SalAjxGetAuditList(
  strSearch: string,
  intPage: number,
  intPageSize: number,
): Promise<PagedResult<AuditLogDto>> {
  const objParams = new URLSearchParams({
    page: String(intPage),
    pageSize: String(intPageSize),
    search: strSearch,
  });
  return await http<PagedResult<AuditLogDto>>(`/sys_audit.ctr/get_list?${objParams}`);
}

import { http } from "~/Gadgets/Common/Aceg_Api";
import type {
  AnalyticsDto,
  CreatedAccount,
  JobDto,
  JobFileDto,
  UserImportRow,
  UserStatisticsDto,
} from "~/Models/Report/Aecm_Report";

const INT_POLL_INTERVAL = 700;

export async function SalAjxGetUserStatistics(): Promise<UserStatisticsDto> {
  return await http<UserStatisticsDto>("/sys_user.ctr/dashboard");
}

export async function SalAjxGetAnalytics(): Promise<AnalyticsDto> {
  return await http<AnalyticsDto>("/sys_report.ctr/get_analytics");
}

// The server builds the workbook in the background: start the job, follow it, fetch the file.
export async function SalAjxExportUsers(
  fncOnProgress: (intProgress: number) => void,
): Promise<JobFileDto> {
  let objJob = await http<JobDto>("/sys_report.ctr/export_users", { method: "POST" });
  const strQuery = new URLSearchParams({ id: objJob.strJobId });
  while (objJob.strStatus === "pending" || objJob.strStatus === "running") {
    await new Promise((fncResolve) => setTimeout(fncResolve, INT_POLL_INTERVAL));
    objJob = await http<JobDto>(`/sys_report.ctr/get_job?${strQuery}`);
    fncOnProgress(objJob.intProgress);
  }
  if (objJob.strStatus === "failed") throw new Error(objJob.strError);
  return await http<JobFileDto>(`/sys_report.ctr/get_job_file?${strQuery}`);
}

export async function SalAjxPreviewImport(
  strContentBase64: string,
): Promise<UserImportRow[]> {
  return await http<UserImportRow[]>("/sys_report.ctr/preview_import", {
    method: "POST",
    body: JSON.stringify({ strContentBase64 }),
  });
}

export async function SalAjxCommitImport(
  arrRows: UserImportRow[],
): Promise<CreatedAccount[]> {
  return await http<CreatedAccount[]>("/sys_report.ctr/commit_import", {
    method: "POST",
    body: JSON.stringify({ arrRows }),
  });
}

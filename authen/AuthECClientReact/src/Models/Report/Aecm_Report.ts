export interface NameCount {
  name: string;
  count: number;
}

// GET sys_user.ctr/dashboard
export interface UserStatisticsDto {
  totalUsers: number;
  activeUsers: number;
  adminCount: number;
  newUsersToday: number;
  maleCount: number;
  femaleCount: number;
}

// GET sys_report.ctr/get_analytics
export interface AnalyticsDto {
  signUpsByMonth: NameCount[];
  documentsByStatus: NameCount[];
}

export interface JobDto {
  strJobId: string;
  strStatus: "pending" | "running" | "done" | "failed";
  intProgress: number;
  strError: string;
}

export interface JobFileDto {
  strFileName: string;
  strMimeType: string;
  strContentBase64: string;
}

export interface UserImportRow {
  intRowNumber: number;
  strEmail: string;
  strFullName: string;
  strPhone: string;
  strGender: string;
  // Resource keys of the Account module; empty = the row can be imported.
  arrErrors: string[];
}

export interface CreatedAccount {
  strEmail: string;
  strPassword: string;
}

export function countOf(arrItems: NameCount[], strName: string): number {
  return arrItems.find((objItem) => objItem.name === strName)?.count ?? 0;
}

export interface AuditLogDto {
  id: string;
  userEmail: string;
  action: string;
  targetId: string;
  statusCode: number;
  ip: string;
  traceId: string;
  createdAt: string;
}

export function isSuccessful(objLog: AuditLogDto): boolean {
  return objLog.statusCode < 400;
}

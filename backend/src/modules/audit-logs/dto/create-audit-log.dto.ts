import { AuditAction, AuditResource } from '@prisma/client';

export interface CreateAuditLogParams {
  actorUserId?: string | null;
  action: AuditAction;
  resource: AuditResource;
  resourceId?: string | null;
  schoolId?: string | null;
  success?: boolean;
  reason?: string | null;
  metadata?: Record<string, any> | null;
  ipAddress?: string | null;
  userAgent?: string | null;
}

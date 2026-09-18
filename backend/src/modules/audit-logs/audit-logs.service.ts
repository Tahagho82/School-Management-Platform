import { Injectable, Logger, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { CreateAuditLogParams } from './dto/create-audit-log.dto';
import { QueryAuditLogsDto } from './dto/query-audit-logs.dto';
import { AuditLog, Role } from '@prisma/client';

@Injectable()
export class AuditLogService {
  private readonly logger = new Logger(AuditLogService.name);

  // Blacklist of sensitive keys to strictly strip from metadata
  private readonly sensitiveKeys = new Set([
    'password',
    'passwordhash',
    'refreshtoken',
    'accesstoken',
    'refreshtokenhash',
    'token',
    'secret',
    'jwt',
    'nationalcode',
  ]);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Log an audit event safely.
   * Failures to record an audit log will not crash or fail the primary transaction.
   */
  async log(params: CreateAuditLogParams): Promise<AuditLog | null> {
    try {
      const sanitizedMeta = this.sanitizeMetadata(params.metadata);

      return await this.prisma.auditLog.create({
        data: {
          actorUserId: params.actorUserId || null,
          action: params.action,
          resource: params.resource,
          resourceId: params.resourceId || null,
          schoolId: params.schoolId || null,
          success: params.success !== undefined ? params.success : true,
          reason: params.reason || null,
          metadata: sanitizedMeta,
          ipAddress: params.ipAddress || null,
          userAgent: params.userAgent || null,
        },
      });
    } catch (error) {
      this.logger.warn(`Failed to write audit log: ${error.message}`);
      return null;
    }
  }

  /**
   * Sanitize metadata object to ensure NO sensitive data (passwords, tokens, national codes) is persisted.
   */
  private sanitizeMetadata(data: any): any {
    if (!data) return null;
    if (typeof data !== 'object') return data;

    if (Array.isArray(data)) {
      return data.map((item) => this.sanitizeMetadata(item));
    }

    const clean: Record<string, any> = {};
    for (const [key, value] of Object.entries(data)) {
      const lowerKey = key.toLowerCase();
      if (this.sensitiveKeys.has(lowerKey)) {
        continue; // Strip sensitive key entirely
      }
      if (value && typeof value === 'object') {
        clean[key] = this.sanitizeMetadata(value);
      } else {
        clean[key] = value;
      }
    }
    return clean;
  }

  /**
   * Query audit logs with strict role-based access control and pagination.
   * SUPER_ADMIN: system-wide or filter by schoolId.
   * SCHOOL_ADMIN: locked strictly to own schoolId. Throws 403 Forbidden if querying another school.
   * Other roles: forbidden.
   */
  async findAll(query: QueryAuditLogsDto, currentUser: any) {
    if (currentUser.role === Role.SCHOOL_ADMIN) {
      // If SCHOOL_ADMIN queries a different schoolId, block with 403 Forbidden
      if (query.schoolId && query.schoolId !== currentUser.schoolId) {
        throw new ForbiddenException('دسترسی به لاگ‌های مدرسه دیگر غیرمجاز است');
      }
    }

    const where: any = {};

    // Apply school scoping
    if (currentUser.role === Role.SCHOOL_ADMIN) {
      where.schoolId = currentUser.schoolId;
    } else if (currentUser.role === Role.SUPER_ADMIN) {
      if (query.schoolId) {
        where.schoolId = query.schoolId;
      }
    } else {
      throw new ForbiddenException('نقش شما مجاز به مشاهده لاگ‌های سیستم نیست');
    }

    if (query.actorUserId) where.actorUserId = query.actorUserId;
    if (query.action) where.action = query.action;
    if (query.resource) where.resource = query.resource;
    if (query.resourceId) where.resourceId = query.resourceId;

    if (query.dateFrom || query.dateTo) {
      where.createdAt = {};
      if (query.dateFrom) where.createdAt.gte = new Date(query.dateFrom);
      if (query.dateTo) where.createdAt.lte = new Date(query.dateTo);
    }

    const page = query.page && query.page > 0 ? query.page : 1;
    const limit = query.limit && query.limit > 0 && query.limit <= 100 ? query.limit : 20;
    const skip = (page - 1) * limit;

    const [total, items] = await Promise.all([
      this.prisma.auditLog.count({ where }),
      this.prisma.auditLog.findMany({
        where,
        include: {
          actorUser: {
            select: {
              id: true,
              username: true,
              firstName: true,
              lastName: true,
              role: true,
            },
          },
          school: {
            select: {
              id: true,
              name: true,
              code: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
    ]);

    return {
      items,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }
}

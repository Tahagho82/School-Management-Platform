import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { CreateWorkReportDto } from './dto/create-work-report.dto';
import { WorkReportStatus, Role, AuditAction, AuditResource } from '@prisma/client';
import { AuditLogService } from '../audit-logs/audit-logs.service';
import { parsePagination, paginateResponse } from '../../common/utils/pagination.util';
import { SAFE_USER_SELECT } from '../../common/utils/user-select.util';

@Injectable()
export class WorkReportsService {
  constructor(
    private prisma: PrismaService,
    private auditLogService: AuditLogService,
  ) {}

  async create(dto: CreateWorkReportDto, studentProfileId: string, schoolId: string, currentUser?: any) {
    let duration = dto.durationMinutes;
    if ((!duration || duration === 0) && dto.startTime && dto.endTime) {
      const [sh, sm] = dto.startTime.split(':').map(Number);
      const [eh, em] = dto.endTime.split(':').map(Number);
      if (!isNaN(sh) && !isNaN(eh)) {
        duration = (eh * 60 + em) - (sh * 60 + sm);
        if (duration < 0) duration += 24 * 60;
      }
    }

    if (dto.studyPlanItemId) {
      const planItem = await this.prisma.studyPlanItem.findUnique({
        where: { id: dto.studyPlanItemId },
        include: { studyPlan: true },
      });
      if (!planItem) {
        throw new NotFoundException('آیتم برنامه مطالعاتی یافت نشد');
      }
      if (planItem.studyPlan.studentId !== studentProfileId) {
        throw new ForbiddenException('این فعالیت مطالعاتی متعلق به شما نیست');
      }
    }

    const report = await this.prisma.workReport.create({
      data: {
        studentId: studentProfileId,
        schoolId,
        studyPlanItemId: dto.studyPlanItemId || undefined,
        activity: dto.activity,
        startTime: dto.startTime,
        endTime: dto.endTime,
        durationMinutes: duration || 60,
        reportDate: dto.reportDate ? new Date(dto.reportDate) : new Date(),
        description: dto.description,
        status: dto.status || WorkReportStatus.DONE,
        notes: dto.notes,
      },
      include: {
        student: { include: { user: { select: SAFE_USER_SELECT } } },
        studyPlanItem: true,
      },
    });

    if (dto.studyPlanItemId) {
      await this.prisma.studyPlanItem.update({
        where: { id: dto.studyPlanItemId },
        data: {
          status: 'COMPLETED',
          isCompleted: true,
        },
      });
    }

    await this.auditLogService.log({
      actorUserId: currentUser?.id || null,
      schoolId: report.schoolId,
      action: AuditAction.CREATE,
      resource: AuditResource.WORK_REPORT,
      resourceId: report.id,
      success: true,
      metadata: {
        activity: report.activity,
        studentId: studentProfileId,
        studyPlanItemId: dto.studyPlanItemId || null,
      },
    });

    return report;
  }

  async findAll(params: {
    studentProfileId?: string;
    counselorProfileId?: string;
    schoolId?: string;
    date?: string;
    search?: string;
    page?: number | string;
    limit?: number | string;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
  }) {
    const where: any = {};

    if (params.studentProfileId) {
      where.studentId = params.studentProfileId;
    }

    if (params.counselorProfileId) {
      where.student = { counselorId: params.counselorProfileId };
    }

    if (params.schoolId) {
      where.schoolId = params.schoolId;
    }

    if (params.date) {
      const start = new Date(params.date);
      start.setHours(0, 0, 0, 0);
      const end = new Date(params.date);
      end.setHours(23, 59, 59, 999);
      where.reportDate = { gte: start, lte: end };
    }

    if (params.search) {
      where.notes = { contains: params.search, mode: 'insensitive' };
    }

    const { isPaginated, page, limit, skip } = parsePagination(params);

    let orderBy: any = { reportDate: 'desc' };
    if (params.sortBy) {
      const allowed = ['reportDate', 'studyDurationMinutes', 'createdAt'];
      if (allowed.includes(params.sortBy)) {
        orderBy = { [params.sortBy]: params.sortOrder === 'asc' ? 'asc' : 'desc' };
      }
    }

    const [total, reports] = await Promise.all([
      isPaginated ? this.prisma.workReport.count({ where }) : Promise.resolve(0),
      this.prisma.workReport.findMany({
        where,
        include: {
          student: {
            include: {
              user: {
                select: { id: true, firstName: true, lastName: true, username: true },
              },
            },
          },
        },
        orderBy,
        skip: isPaginated ? skip : undefined,
        take: isPaginated ? limit : undefined,
      }),
    ]);

    return paginateResponse(reports, total || reports.length, page, limit, isPaginated);
  }

  async findOne(id: string, currentUser?: any) {
    const report = await this.prisma.workReport.findUnique({
      where: { id },
      include: {
        student: { include: { user: { select: SAFE_USER_SELECT } } },
      },
    });

    if (!report) {
      throw new NotFoundException('گزارش کار یافت نشد');
    }

    if (currentUser) {
      if (currentUser.role === Role.SUPER_ADMIN) {
        // Allowed
      } else if (currentUser.role === Role.STUDENT) {
        const studentProfileId = currentUser.studentProfile?.id;
        if (report.studentId !== studentProfileId) {
          throw new ForbiddenException('شما فقط مجاز به مشاهده گزارش کار خود هستید');
        }
      } else if (currentUser.role === Role.COUNSELOR) {
        const counselorProfileId = currentUser.counselorProfile?.id;
        if (report.student?.counselorId !== counselorProfileId) {
          throw new ForbiddenException('این گزارش کار متعلق به دانش‌آموز تحت نظر شما نیست');
        }
      } else if (currentUser.role === Role.SCHOOL_ADMIN || currentUser.role === Role.VICE_PRINCIPAL) {
        if (report.schoolId && currentUser.schoolId && report.schoolId !== currentUser.schoolId) {
          throw new ForbiddenException('دسترسی غیرمجاز به گزارش کار مدرسه دیگر');
        }
      } else {
        throw new ForbiddenException('نقش شما مجاز به مشاهده این گزارش کار نیست');
      }
    }

    return report;
  }

  async update(id: string, dto: any, currentUser?: any) {
    const report = await this.prisma.workReport.findUnique({
      where: { id },
      include: { student: true },
    });
    if (!report) {
      throw new NotFoundException('گزارش کار یافت نشد');
    }

    if (currentUser) {
      if (currentUser.role === Role.SUPER_ADMIN) {
        // Allowed
      } else if (currentUser.role === Role.STUDENT) {
        const studentProfileId = currentUser.studentProfile?.id;
        if (report.studentId !== studentProfileId) {
          throw new ForbiddenException('شما فقط مجاز به ویرایش گزارش کار خود هستید');
        }
      } else if (currentUser.role === Role.COUNSELOR) {
        const counselorProfileId = currentUser.counselorProfile?.id;
        if (report.student?.counselorId !== counselorProfileId) {
          throw new ForbiddenException('این گزارش کار متعلق به دانش‌آموز تحت نظر شما نیست');
        }
      } else if (currentUser.role === Role.SCHOOL_ADMIN || currentUser.role === Role.VICE_PRINCIPAL) {
        if (report.schoolId && currentUser.schoolId && report.schoolId !== currentUser.schoolId) {
          throw new ForbiddenException('دسترسی غیرمجاز به گزارش کار مدرسه دیگر');
        }
      } else {
        throw new ForbiddenException('شما مجاز به ویرایش این گزارش کار نیستید');
      }
    }

    let duration = dto.durationMinutes;
    const startTime = dto.startTime || report.startTime;
    const endTime = dto.endTime || report.endTime;
    if ((!duration || duration === 0) && startTime && endTime) {
      const [sh, sm] = startTime.split(':').map(Number);
      const [eh, em] = endTime.split(':').map(Number);
      if (!isNaN(sh) && !isNaN(eh)) {
        duration = (eh * 60 + em) - (sh * 60 + sm);
        if (duration < 0) duration += 24 * 60;
      }
    }

    const updated = await this.prisma.workReport.update({
      where: { id },
      data: {
        activity: dto.activity,
        startTime: dto.startTime,
        endTime: dto.endTime,
        durationMinutes: duration !== undefined ? duration : undefined,
        reportDate: dto.reportDate ? new Date(dto.reportDate) : undefined,
        description: dto.description,
        status: dto.status,
        notes: dto.notes,
      },
      include: {
        student: { include: { user: { select: SAFE_USER_SELECT } } },
      },
    });

    await this.auditLogService.log({
      actorUserId: currentUser?.id || null,
      schoolId: report.schoolId,
      action: AuditAction.UPDATE,
      resource: AuditResource.WORK_REPORT,
      resourceId: id,
      success: true,
      metadata: { activity: updated.activity, updatedFields: Object.keys(dto) },
    });

    return updated;
  }

  async delete(id: string, currentUser?: any) {
    const report = await this.prisma.workReport.findUnique({
      where: { id },
      include: { student: true },
    });
    if (!report) {
      throw new NotFoundException('گزارش کار یافت نشد');
    }

    if (currentUser) {
      if (currentUser.role === Role.SUPER_ADMIN) {
        // Allowed
      } else if (currentUser.role === Role.STUDENT) {
        const studentProfileId = currentUser.studentProfile?.id;
        if (report.studentId !== studentProfileId) {
          throw new ForbiddenException('شما فقط مجاز به حذف گزارش کار خود هستید');
        }
      } else if (currentUser.role === Role.COUNSELOR) {
        const counselorProfileId = currentUser.counselorProfile?.id;
        if (report.student?.counselorId !== counselorProfileId) {
          throw new ForbiddenException('این گزارش کار متعلق به دانش‌آموز تحت نظر شما نیست');
        }
      } else if (currentUser.role === Role.SCHOOL_ADMIN || currentUser.role === Role.VICE_PRINCIPAL) {
        if (report.schoolId && currentUser.schoolId && report.schoolId !== currentUser.schoolId) {
          throw new ForbiddenException('دسترسی غیرمجاز به گزارش کار مدرسه دیگر');
        }
      } else {
        throw new ForbiddenException('شما مجاز به حذف این گزارش کار نیستید');
      }
    }

    await this.prisma.workReport.delete({ where: { id } });

    await this.auditLogService.log({
      actorUserId: currentUser?.id || null,
      schoolId: report.schoolId,
      action: AuditAction.DELETE,
      resource: AuditResource.WORK_REPORT,
      resourceId: id,
      success: true,
      metadata: { activity: report.activity },
    });

    return { message: 'گزارش کار با موفقیت حذف شد', deleted: true };
  }
}

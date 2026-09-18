import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { CreateStudyPlanDto } from './dto/create-study-plan.dto';
import { UpdateStudyPlanDto } from './dto/update-study-plan.dto';
import { AddPlanItemDto } from './dto/add-plan-item.dto';
import { UpdatePlanItemDto } from './dto/update-plan-item.dto';
import { UpdatePlanStatusDto } from './dto/update-plan-status.dto';
import { Role, AuditAction, AuditResource, StudyPlanStatus, StudyPlanItemStatus, NotificationType } from '@prisma/client';
import { AuditLogService } from '../audit-logs/audit-logs.service';
import { NotificationsService } from '../notifications/notifications.service';
import { parsePagination, paginateResponse } from '../../common/utils/pagination.util';
import { SAFE_USER_SELECT } from '../../common/utils/user-select.util';

const VALID_ITEM_STATUSES: string[] = ['TODO', 'IN_PROGRESS', 'COMPLETED', 'MISSED'];
const PERSIAN_DAY_NAMES = ['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنج‌شنبه', 'جمعه'];

@Injectable()
export class StudyPlansService {
  constructor(
    private prisma: PrismaService,
    private auditLogService: AuditLogService,
    private notificationsService: NotificationsService,
  ) {}

  private getTodayDayOfWeek(): number {
    const jsDay = new Date().getDay(); // 0: Sunday, 1: Monday, ..., 6: Saturday
    return (jsDay + 1) % 7; // 0: Saturday (شنبه), 1: Sunday (یکشنبه), ..., 6: Friday (جمعه)
  }

  async create(dto: CreateStudyPlanDto, counselorProfileId: string, schoolId: string, currentUser?: any) {
    // Validate student exists
    const student = await this.prisma.studentProfile.findFirst({
      where: {
        OR: [{ id: dto.studentProfileId }, { userId: dto.studentProfileId }],
      },
      include: { user: { select: SAFE_USER_SELECT } },
    });

    if (!student) {
      throw new NotFoundException('دانش‌آموز مورد نظر یافت نشد');
    }

    // Enforce counselor assignment scope
    if (counselorProfileId) {
      if (student.counselorId && student.counselorId !== counselorProfileId) {
        throw new ForbiddenException('این دانش‌آموز به شما اختصاص داده نشده است');
      }
      if (!student.counselorId) {
        const studentSchoolId = student.schoolId || student.user?.schoolId;
        if (studentSchoolId && currentUser?.schoolId && studentSchoolId !== currentUser.schoolId) {
          throw new ForbiddenException('این دانش‌آموز متعلق به مدرسه شما نیست');
        }
        await this.prisma.studentProfile.update({
          where: { id: student.id },
          data: { counselorId: counselorProfileId },
        });
      }
    }

    const targetSchoolId = schoolId || student.schoolId || student.user.schoolId;

    const plan = await this.prisma.studyPlan.create({
      data: {
        title: dto.title,
        schoolId: targetSchoolId,
        counselorId: counselorProfileId,
        studentId: student.id,
        status: dto.status || StudyPlanStatus.ACTIVE,
        startDate: new Date(dto.startDate),
        endDate: new Date(dto.endDate),
        notes: dto.notes,
        items: dto.items && dto.items.length > 0
          ? {
              create: dto.items.map((item) => ({
                title: item.title,
                subject: item.subject,
                courseId: item.courseId || null,
                scheduledDate: item.scheduledDate ? new Date(item.scheduledDate) : null,
                activityType: item.activityType || 'مطالعه',
                dayOfWeek: item.dayOfWeek,
                scheduledTime: item.scheduledTime,
                durationMinutes: item.durationMinutes || 60,
                priority: item.priority,
                isCompleted: item.isCompleted || item.status === StudyPlanItemStatus.COMPLETED || false,
                status: (item.status || (item.isCompleted ? StudyPlanItemStatus.COMPLETED : StudyPlanItemStatus.TODO)) as StudyPlanItemStatus,
                notes: item.notes,
              })),
            }
          : undefined,
      },
      include: {
        student: { include: { user: { select: SAFE_USER_SELECT } } },
        counselor: { include: { user: { select: SAFE_USER_SELECT } } },
        items: {
          include: {
            course: { select: { id: true, name: true, code: true } },
            workReports: { select: { id: true, reportDate: true, durationMinutes: true, activity: true } },
          },
          orderBy: [{ dayOfWeek: 'asc' }, { scheduledTime: 'asc' }],
        },
      },
    });

    await this.auditLogService.log({
      actorUserId: currentUser?.id || null,
      schoolId: plan.schoolId,
      action: AuditAction.CREATE,
      resource: AuditResource.STUDY_PLAN,
      resourceId: plan.id,
      success: true,
      metadata: { title: plan.title, studentId: student.id, status: plan.status },
    });

    await this.notificationsService.notifyStudentAndParents(student.id, {
      schoolId: plan.schoolId,
      type: NotificationType.STUDY_PLAN_UPDATED,
      title: 'برنامه مطالعاتی جدید',
      message: `برنامه مطالعاتی «${plan.title}» توسط مشاور ثبت شد`,
      metadata: { studyPlanId: plan.id },
    });

    return plan;
  }

  async findAll(params: {
    counselorProfileId?: string;
    studentProfileId?: string;
    schoolId?: string;
    search?: string;
    status?: StudyPlanStatus;
    page?: number | string;
    limit?: number | string;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
  }) {
    const where: any = {};

    if (params.schoolId) {
      where.schoolId = params.schoolId;
    }

    if (params.counselorProfileId) {
      where.counselorId = params.counselorProfileId;
    }

    if (params.studentProfileId) {
      where.studentId = params.studentProfileId;
    }

    if (params.status) {
      where.status = params.status;
    }

    if (params.search) {
      const searchCondition = [
        { title: { contains: params.search, mode: 'insensitive' } },
        { notes: { contains: params.search, mode: 'insensitive' } },
      ];
      if (where.OR) {
        where.AND = [{ OR: where.OR }, { OR: searchCondition }];
        delete where.OR;
      } else {
        where.OR = searchCondition;
      }
    }

    const { isPaginated, page, limit, skip } = parsePagination(params);

    let orderBy: any = { createdAt: 'desc' };
    if (params.sortBy) {
      const allowed = ['createdAt', 'startDate', 'endDate', 'title', 'status'];
      if (allowed.includes(params.sortBy)) {
        orderBy = { [params.sortBy]: params.sortOrder === 'asc' ? 'asc' : 'desc' };
      }
    }

    const [total, plans] = await Promise.all([
      isPaginated ? this.prisma.studyPlan.count({ where }) : Promise.resolve(0),
      this.prisma.studyPlan.findMany({
        where,
        include: {
          student: { include: { user: { select: SAFE_USER_SELECT } } },
          counselor: { include: { user: { select: SAFE_USER_SELECT } } },
          items: {
            include: {
              course: { select: { id: true, name: true, code: true } },
              workReports: { select: { id: true, reportDate: true, durationMinutes: true, activity: true } },
            },
            orderBy: [{ dayOfWeek: 'asc' }, { scheduledTime: 'asc' }],
          },
        },
        orderBy,
        skip: isPaginated ? skip : undefined,
        take: isPaginated ? limit : undefined,
      }),
    ]);

    return paginateResponse(plans, total || plans.length, page, limit, isPaginated);
  }

  async findOne(id: string, currentUser?: any) {
    const plan = await this.prisma.studyPlan.findUnique({
      where: { id },
      include: {
        student: { include: { user: { select: SAFE_USER_SELECT } } },
        counselor: { include: { user: { select: SAFE_USER_SELECT } } },
        items: {
          include: {
            course: { select: { id: true, name: true, code: true } },
            workReports: { select: { id: true, reportDate: true, durationMinutes: true, activity: true } },
          },
          orderBy: [{ dayOfWeek: 'asc' }, { scheduledTime: 'asc' }],
        },
      },
    });

    if (!plan) {
      throw new NotFoundException('برنامه مطالعاتی یافت نشد');
    }

    if (currentUser) {
      if (currentUser.role === Role.SUPER_ADMIN) {
        // Allowed
      } else if (currentUser.role === Role.SCHOOL_ADMIN || currentUser.role === Role.VICE_PRINCIPAL) {
        if (plan.schoolId && currentUser.schoolId && plan.schoolId !== currentUser.schoolId) {
          throw new ForbiddenException('دسترسی غیرمجاز به برنامه مطالعاتی مدرسه دیگر');
        }
      } else if (currentUser.role === Role.COUNSELOR) {
        const counselorProfileId = currentUser.counselorProfile?.id;
        const isCreator = plan.counselorId === counselorProfileId;
        const isAssigned = plan.student?.counselorId === counselorProfileId;
        if (!isCreator && !isAssigned) {
          throw new ForbiddenException('این برنامه مطالعاتی متعلق به دانش‌آموز تحت نظر شما نیست');
        }
      } else if (currentUser.role === Role.STUDENT) {
        const studentProfileId = currentUser.studentProfile?.id;
        if (plan.studentId !== studentProfileId) {
          throw new ForbiddenException('شما فقط مجاز به مشاهده برنامه مطالعاتی خود هستید');
        }
      } else {
        throw new ForbiddenException('نقش شما مجاز به مشاهده این برنامه مطالعاتی نیست');
      }
    }

    return plan;
  }

  async updatePlanStatus(id: string, dto: UpdatePlanStatusDto, currentUser?: any) {
    const plan = await this.prisma.studyPlan.findUnique({
      where: { id },
      include: { student: true },
    });
    if (!plan) {
      throw new NotFoundException('برنامه مطالعاتی یافت نشد');
    }

    if (currentUser) {
      if (currentUser.role === Role.SUPER_ADMIN) {
        // Allowed
      } else if (currentUser.role === Role.SCHOOL_ADMIN) {
        if (plan.schoolId && currentUser.schoolId && plan.schoolId !== currentUser.schoolId) {
          throw new ForbiddenException('دسترسی غیرمجاز به برنامه مطالعاتی مدرسه دیگر');
        }
      } else if (currentUser.role === Role.COUNSELOR) {
        const counselorProfileId = currentUser.counselorProfile?.id;
        const isCreator = plan.counselorId === counselorProfileId;
        const isAssigned = plan.student?.counselorId === counselorProfileId;
        if (!isCreator && !isAssigned) {
          throw new ForbiddenException('شما مجاز به تغییر وضعیت این برنامه مطالعاتی نیستید');
        }
      } else {
        throw new ForbiddenException('شما مجاز به تغییر وضعیت این برنامه مطالعاتی نیستید');
      }
    }

    const updated = await this.prisma.studyPlan.update({
      where: { id },
      data: { status: dto.status },
      include: {
        student: { include: { user: { select: SAFE_USER_SELECT } } },
        counselor: { include: { user: { select: SAFE_USER_SELECT } } },
        items: {
          include: {
            course: { select: { id: true, name: true, code: true } },
            workReports: { select: { id: true, reportDate: true, durationMinutes: true, activity: true } },
          },
          orderBy: [{ dayOfWeek: 'asc' }, { scheduledTime: 'asc' }],
        },
      },
    });

    await this.auditLogService.log({
      actorUserId: currentUser?.id || null,
      schoolId: plan.schoolId,
      action: AuditAction.UPDATE,
      resource: AuditResource.STUDY_PLAN,
      resourceId: id,
      success: true,
      metadata: { action: 'UPDATE_STATUS', oldStatus: plan.status, newStatus: dto.status },
    });

    return updated;
  }

  async addItem(planId: string, dto: AddPlanItemDto, currentUser?: any) {
    const plan = await this.prisma.studyPlan.findUnique({
      where: { id: planId },
      include: { student: true },
    });
    if (!plan) {
      throw new NotFoundException('برنامه مطالعاتی یافت نشد');
    }

    // Lifecycle check: prevent adding items to COMPLETED or ARCHIVED plan
    if (plan.status === StudyPlanStatus.COMPLETED || plan.status === StudyPlanStatus.ARCHIVED) {
      throw new ForbiddenException('امکان افزودن فعالیت به برنامه تکمیل‌شده یا بایگانی‌شده وجود ندارد');
    }

    if (currentUser) {
      if (currentUser.role === Role.SUPER_ADMIN) {
        // Allowed
      } else if (currentUser.role === Role.SCHOOL_ADMIN || currentUser.role === Role.VICE_PRINCIPAL) {
        if (plan.schoolId && currentUser.schoolId && plan.schoolId !== currentUser.schoolId) {
          throw new ForbiddenException('دسترسی غیرمجاز به برنامه مطالعاتی مدرسه دیگر');
        }
      } else if (currentUser.role === Role.COUNSELOR) {
        const counselorProfileId = currentUser.counselorProfile?.id;
        const isCreator = plan.counselorId === counselorProfileId;
        const isAssigned = plan.student?.counselorId === counselorProfileId;
        if (!isCreator && !isAssigned) {
          throw new ForbiddenException('شما مجاز به افزودن آیتم به این برنامه مطالعاتی نیستید');
        }
      } else {
        throw new ForbiddenException('شما مجاز به افزودن آیتم به این برنامه نیستید');
      }
    }

    const isComp = dto.isCompleted || dto.status === StudyPlanItemStatus.COMPLETED || false;
    const initialStatus = (dto.status || (isComp ? StudyPlanItemStatus.COMPLETED : StudyPlanItemStatus.TODO)) as StudyPlanItemStatus;

    const item = await this.prisma.studyPlanItem.create({
      data: {
        studyPlanId: planId,
        title: dto.title,
        subject: dto.subject,
        courseId: dto.courseId || null,
        scheduledDate: dto.scheduledDate ? new Date(dto.scheduledDate) : null,
        activityType: dto.activityType || 'مطالعه',
        dayOfWeek: dto.dayOfWeek,
        scheduledTime: dto.scheduledTime,
        durationMinutes: dto.durationMinutes || 60,
        priority: dto.priority,
        isCompleted: isComp,
        status: initialStatus,
        notes: dto.notes,
      },
      include: {
        course: { select: { id: true, name: true, code: true } },
      },
    });

    await this.auditLogService.log({
      actorUserId: currentUser?.id || null,
      schoolId: plan.schoolId,
      action: AuditAction.CREATE,
      resource: AuditResource.STUDY_PLAN,
      resourceId: item.id,
      success: true,
      metadata: { planId, title: item.title, subject: item.subject },
    });

    return item;
  }

  private verifyItemAccess(item: any, currentUser: any) {
    if (currentUser.role === Role.SUPER_ADMIN) {
      return;
    }
    if (currentUser.role === Role.STUDENT) {
      const studentProfileId = currentUser.studentProfile?.id;
      if (!studentProfileId || item.studyPlan.studentId !== studentProfileId) {
        throw new ForbiddenException('شما فقط مجاز به تغییر وضعیت آیتم‌های برنامه خود هستید');
      }
      return;
    }
    if (currentUser.role === Role.COUNSELOR) {
      const counselorProfileId = currentUser.counselorProfile?.id;
      const isCreator = item.studyPlan.counselorId === counselorProfileId;
      const isAssigned = item.studyPlan.student?.counselorId === counselorProfileId;
      if (!isCreator && !isAssigned) {
        throw new ForbiddenException('این برنامه مطالعاتی متعلق به دانش‌آموز تحت نظر شما نیست');
      }
      return;
    }
    if (currentUser.role === Role.SCHOOL_ADMIN || currentUser.role === Role.VICE_PRINCIPAL) {
      if (item.studyPlan.schoolId && currentUser.schoolId && item.studyPlan.schoolId !== currentUser.schoolId) {
        throw new ForbiddenException('دسترسی غیرمجاز به آیتم برنامه مطالعاتی مدرسه دیگر');
      }
      return;
    }
    throw new ForbiddenException('نقش شما مجاز به ویرایش این آیتم نیست');
  }

  async toggleItemCompletion(itemId: string, isCompleted: boolean, currentUser?: any) {
    return this.updateItemStatus(itemId, isCompleted ? StudyPlanItemStatus.COMPLETED : StudyPlanItemStatus.TODO, isCompleted, currentUser);
  }

  async updateItemStatus(itemId: string, status?: any, isCompleted?: boolean, currentUser?: any) {
    const item = await this.prisma.studyPlanItem.findUnique({
      where: { id: itemId },
      include: {
        studyPlan: {
          include: { student: true },
        },
      },
    });
    if (!item) {
      throw new NotFoundException('آیتم برنامه یافت نشد');
    }

    // Lifecycle check: prevent modifying activities of COMPLETED or ARCHIVED plan
    if (item.studyPlan.status === StudyPlanStatus.COMPLETED || item.studyPlan.status === StudyPlanStatus.ARCHIVED) {
      throw new ForbiddenException('امکان تغییر وضعیت فعالیت در برنامه تکمیل‌شده یا بایگانی‌شده وجود ندارد');
    }

    if (currentUser) {
      this.verifyItemAccess(item, currentUser);
    }

    // Determine target status
    let targetStatus: StudyPlanItemStatus;
    if (status) {
      if (!VALID_ITEM_STATUSES.includes(status)) {
        throw new BadRequestException(`وضعیت نامعتبر است. مقادیر مجاز: ${VALID_ITEM_STATUSES.join(', ')}`);
      }
      targetStatus = status as StudyPlanItemStatus;
    } else if (isCompleted !== undefined) {
      targetStatus = isCompleted ? StudyPlanItemStatus.COMPLETED : StudyPlanItemStatus.TODO;
    } else {
      targetStatus = item.status;
    }

    // State machine rule: student cannot revert a COMPLETED activity back to TODO or IN_PROGRESS
    if (
      currentUser &&
      currentUser.role === Role.STUDENT &&
      item.status === StudyPlanItemStatus.COMPLETED &&
      targetStatus !== StudyPlanItemStatus.COMPLETED
    ) {
      throw new ForbiddenException('دانش‌آموز امکان بازگرداندن فعالیت تکمیل‌شده را ندارد');
    }

    const completed = targetStatus === StudyPlanItemStatus.COMPLETED;

    const updated = await this.prisma.studyPlanItem.update({
      where: { id: itemId },
      data: {
        status: targetStatus,
        isCompleted: completed,
      },
      include: {
        course: { select: { id: true, name: true, code: true } },
        workReports: { select: { id: true, reportDate: true, durationMinutes: true, activity: true } },
      },
    });

    await this.auditLogService.log({
      actorUserId: currentUser?.id || null,
      schoolId: item.studyPlan.schoolId,
      action: AuditAction.UPDATE,
      resource: AuditResource.STUDY_PLAN,
      resourceId: itemId,
      success: true,
      metadata: {
        action: 'UPDATE_ITEM_STATUS',
        previousStatus: item.status,
        newStatus: targetStatus,
        isCompleted: completed,
      },
    });

    return updated;
  }

  async updateItem(itemId: string, dto: UpdatePlanItemDto, currentUser?: any) {
    const item = await this.prisma.studyPlanItem.findUnique({
      where: { id: itemId },
      include: {
        studyPlan: {
          include: { student: true },
        },
      },
    });
    if (!item) {
      throw new NotFoundException('آیتم برنامه یافت نشد');
    }

    // Lifecycle check
    if (item.studyPlan.status === StudyPlanStatus.COMPLETED || item.studyPlan.status === StudyPlanStatus.ARCHIVED) {
      throw new ForbiddenException('امکان ویرایش فعالیت در برنامه تکمیل‌شده یا بایگانی‌شده وجود ندارد');
    }

    if (currentUser) {
      this.verifyItemAccess(item, currentUser);
    }

    let isComp = dto.isCompleted;
    let targetStatus = dto.status as StudyPlanItemStatus | undefined;
    if (targetStatus && isComp === undefined) {
      isComp = targetStatus === StudyPlanItemStatus.COMPLETED;
    } else if (isComp !== undefined && !targetStatus) {
      targetStatus = isComp ? StudyPlanItemStatus.COMPLETED : StudyPlanItemStatus.TODO;
    }

    const updated = await this.prisma.studyPlanItem.update({
      where: { id: itemId },
      data: {
        title: dto.title,
        subject: dto.subject,
        courseId: dto.courseId !== undefined ? dto.courseId : undefined,
        scheduledDate: dto.scheduledDate ? new Date(dto.scheduledDate) : undefined,
        activityType: dto.activityType,
        dayOfWeek: dto.dayOfWeek,
        scheduledTime: dto.scheduledTime,
        durationMinutes: dto.durationMinutes,
        priority: dto.priority,
        isCompleted: isComp,
        status: targetStatus,
        notes: dto.notes,
      },
      include: {
        course: { select: { id: true, name: true, code: true } },
        workReports: { select: { id: true, reportDate: true, durationMinutes: true, activity: true } },
      },
    });

    await this.auditLogService.log({
      actorUserId: currentUser?.id || null,
      schoolId: item.studyPlan.schoolId,
      action: AuditAction.UPDATE,
      resource: AuditResource.STUDY_PLAN,
      resourceId: itemId,
      success: true,
      metadata: { title: updated.title, updatedFields: Object.keys(dto) },
    });

    return updated;
  }

  async deleteItem(itemId: string, currentUser?: any) {
    const item = await this.prisma.studyPlanItem.findUnique({
      where: { id: itemId },
      include: {
        studyPlan: {
          include: { student: true },
        },
      },
    });
    if (!item) {
      throw new NotFoundException('آیتم برنامه یافت نشد');
    }

    // Lifecycle check
    if (item.studyPlan.status === StudyPlanStatus.COMPLETED || item.studyPlan.status === StudyPlanStatus.ARCHIVED) {
      throw new ForbiddenException('امکان حذف فعالیت از برنامه تکمیل‌شده یا بایگانی‌شده وجود ندارد');
    }

    if (currentUser) {
      this.verifyItemAccess(item, currentUser);
    }

    await this.prisma.studyPlanItem.delete({ where: { id: itemId } });

    await this.auditLogService.log({
      actorUserId: currentUser?.id || null,
      schoolId: item.studyPlan.schoolId,
      action: AuditAction.DELETE,
      resource: AuditResource.STUDY_PLAN,
      resourceId: itemId,
      success: true,
      metadata: { title: item.title },
    });

    return { message: 'آیتم برنامه مطالعاتی با موفقیت حذف شد', deleted: true };
  }

  async update(id: string, dto: UpdateStudyPlanDto, currentUser?: any) {
    const plan = await this.prisma.studyPlan.findUnique({
      where: { id },
      include: { student: true },
    });
    if (!plan) {
      throw new NotFoundException('برنامه مطالعاتی یافت نشد');
    }

    if (currentUser) {
      if (currentUser.role === Role.SUPER_ADMIN) {
        // Allowed
      } else if (currentUser.role === Role.SCHOOL_ADMIN) {
        if (plan.schoolId && currentUser.schoolId && plan.schoolId !== currentUser.schoolId) {
          throw new ForbiddenException('دسترسی غیرمجاز به برنامه مطالعاتی مدرسه دیگر');
        }
      } else if (currentUser.role === Role.COUNSELOR) {
        const counselorProfileId = currentUser.counselorProfile?.id;
        const isCreator = plan.counselorId === counselorProfileId;
        const isAssigned = plan.student?.counselorId === counselorProfileId;
        if (!isCreator && !isAssigned) {
          throw new ForbiddenException('شما مجاز به ویرایش این برنامه مطالعاتی نیستید');
        }
      } else {
        throw new ForbiddenException('شما مجاز به ویرایش این برنامه مطالعاتی نیستید');
      }
    }

    const updated = await this.prisma.studyPlan.update({
      where: { id },
      data: {
        title: dto.title,
        status: dto.status,
        startDate: dto.startDate ? new Date(dto.startDate) : undefined,
        endDate: dto.endDate ? new Date(dto.endDate) : undefined,
        notes: dto.notes,
      },
      include: {
        student: { include: { user: { select: SAFE_USER_SELECT } } },
        counselor: { include: { user: { select: SAFE_USER_SELECT } } },
        items: {
          include: {
            course: { select: { id: true, name: true, code: true } },
            workReports: { select: { id: true, reportDate: true, durationMinutes: true, activity: true } },
          },
          orderBy: [{ dayOfWeek: 'asc' }, { scheduledTime: 'asc' }],
        },
      },
    });

    await this.auditLogService.log({
      actorUserId: currentUser?.id || null,
      schoolId: plan.schoolId,
      action: AuditAction.UPDATE,
      resource: AuditResource.STUDY_PLAN,
      resourceId: id,
      success: true,
      metadata: { title: updated.title, updatedFields: Object.keys(dto) },
    });

    return updated;
  }

  async delete(id: string, currentUser?: any) {
    const plan = await this.prisma.studyPlan.findUnique({
      where: { id },
      include: { student: true },
    });
    if (!plan) {
      throw new NotFoundException('برنامه مطالعاتی یافت نشد');
    }

    if (currentUser) {
      if (currentUser.role === Role.SUPER_ADMIN) {
        // Allowed
      } else if (currentUser.role === Role.SCHOOL_ADMIN) {
        if (plan.schoolId && currentUser.schoolId && plan.schoolId !== currentUser.schoolId) {
          throw new ForbiddenException('دسترسی غیرمجاز به برنامه مطالعاتی مدرسه دیگر');
        }
      } else if (currentUser.role === Role.COUNSELOR) {
        const counselorProfileId = currentUser.counselorProfile?.id;
        const isCreator = plan.counselorId === counselorProfileId;
        const isAssigned = plan.student?.counselorId === counselorProfileId;
        if (!isCreator && !isAssigned) {
          throw new ForbiddenException('شما مجاز به حذف این برنامه مطالعاتی نیستید');
        }
      } else {
        throw new ForbiddenException('شما مجاز به حذف این برنامه مطالعاتی نیستید');
      }
    }

    const deleted = await this.prisma.studyPlan.delete({ where: { id } });

    await this.auditLogService.log({
      actorUserId: currentUser?.id || null,
      schoolId: plan.schoolId,
      action: AuditAction.DELETE,
      resource: AuditResource.STUDY_PLAN,
      resourceId: id,
      success: true,
      metadata: { title: plan.title },
    });

    return deleted;
  }

  /**
   * Phase 9.2: Counselor Overview KPI Dashboard
   * Aggregates real-time stats for the counselor's assigned students.
   */
  async getCounselorOverview(currentUser: any) {
    let studentFilter: any = {};

    if (currentUser.role === Role.COUNSELOR) {
      const counselorProfileId = currentUser.counselorProfile?.id;
      if (!counselorProfileId) {
        throw new ForbiddenException('پروفایل مشاوره یافت نشد');
      }
      studentFilter = {
        counselorId: counselorProfileId,
        ...(currentUser.schoolId ? { schoolId: currentUser.schoolId } : {}),
      };
    } else if (currentUser.role === Role.SCHOOL_ADMIN || currentUser.role === Role.VICE_PRINCIPAL) {
      if (!currentUser.schoolId) {
        return {
          overview: {
            myStudentsCount: 0,
            activePlansCount: 0,
            needsAttentionCount: 0,
            completedPlansCount: 0,
          },
          students: [],
        };
      }
      studentFilter = { schoolId: currentUser.schoolId };
    } else if (currentUser.role === Role.SUPER_ADMIN) {
      studentFilter = {};
    } else {
      throw new ForbiddenException('دسترسی غیرمجاز به نمای کلی مشاور');
    }

    // Fetch assigned students with their enrollments, active plans, and work reports
    const students = await this.prisma.studentProfile.findMany({
      where: studentFilter,
      include: {
        user: { select: SAFE_USER_SELECT },
        enrollments: {
          include: {
            class: { select: { id: true, name: true, gradeLevel: true } },
          },
          take: 1,
        },
        studyPlans: {
          include: {
            items: {
              include: {
                course: { select: { id: true, name: true, code: true } },
                workReports: { select: { id: true, reportDate: true, durationMinutes: true, activity: true } },
              },
              orderBy: [{ dayOfWeek: 'asc' }, { scheduledTime: 'asc' }],
            },
          },
          orderBy: { createdAt: 'desc' },
        },
        workReports: {
          orderBy: { reportDate: 'desc' },
          take: 1,
          select: { id: true, activity: true, reportDate: true, durationMinutes: true, description: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const todayDayOfWeek = this.getTodayDayOfWeek();

    let totalActivePlansCount = 0;
    let totalCompletedPlansCount = 0;
    let needsAttentionCount = 0;

    const studentsList = students.map((student) => {
      // Find active plan or fallback to latest
      const activePlan = student.studyPlans.find((p) => p.status === StudyPlanStatus.ACTIVE);

      if (activePlan) {
        totalActivePlansCount++;
      }

      // Count completed plans
      const studentCompletedPlans = student.studyPlans.filter((p) => p.status === StudyPlanStatus.COMPLETED).length;
      totalCompletedPlansCount += studentCompletedPlans;

      // Calculate today's items & progress
      const currentItems = activePlan ? activePlan.items : [];
      const todayItems = currentItems.filter((item) => item.dayOfWeek === todayDayOfWeek);
      const todayTotal = todayItems.length;
      const todayCompleted = todayItems.filter((i) => i.status === StudyPlanItemStatus.COMPLETED || i.isCompleted).length;
      const todayPercentage = todayTotal > 0 ? Math.round((todayCompleted / todayTotal) * 100) : 0;

      // Calculate weekly items & progress
      const weeklyTotal = currentItems.length;
      const weeklyCompleted = currentItems.filter((i) => i.status === StudyPlanItemStatus.COMPLETED || i.isCompleted).length;
      const weeklyPercentage = weeklyTotal > 0 ? Math.round((weeklyCompleted / weeklyTotal) * 100) : 0;

      const missedCount = currentItems.filter((i) => i.status === StudyPlanItemStatus.MISSED).length;
      const pendingCount = currentItems.filter(
        (i) => i.status === StudyPlanItemStatus.TODO || i.status === StudyPlanItemStatus.IN_PROGRESS,
      ).length;

      // Criteria for "Needs Attention":
      // 1) No active plan, OR
      // 2) 2 or more missed activities, OR
      // 3) Weekly completion rate below 50% with at least 3 planned activities
      const needsAttention = !activePlan || missedCount >= 2 || (weeklyTotal >= 3 && weeklyPercentage < 50);
      if (needsAttention) {
        needsAttentionCount++;
      }

      return {
        id: student.id,
        userId: student.userId,
        firstName: student.user.firstName,
        lastName: student.user.lastName,
        nationalCode: student.user.nationalCode,
        gradeLevel: student.gradeLevel || student.enrollments[0]?.class?.gradeLevel || null,
        className: student.enrollments[0]?.class?.name || null,
        activePlan: activePlan
          ? {
              id: activePlan.id,
              title: activePlan.title,
              status: activePlan.status,
              startDate: activePlan.startDate,
              endDate: activePlan.endDate,
              totalItems: activePlan.items.length,
            }
          : null,
        todayProgress: {
          total: todayTotal,
          completed: todayCompleted,
          percentage: todayPercentage,
        },
        weeklyProgress: {
          total: weeklyTotal,
          completed: weeklyCompleted,
          percentage: weeklyPercentage,
        },
        missedCount,
        pendingCount,
        needsAttention,
        lastWorkReport: student.workReports[0] || null,
      };
    });

    return {
      overview: {
        myStudentsCount: students.length,
        activePlansCount: totalActivePlansCount,
        needsAttentionCount,
        completedPlansCount: totalCompletedPlansCount,
      },
      students: studentsList,
    };
  }

  /**
   * Helper to verify access to a student's planning resources
   */
  private async resolveAndVerifyStudent(studentId: string, currentUser?: any) {
    const student = await this.prisma.studentProfile.findFirst({
      where: {
        OR: [{ id: studentId }, { userId: studentId }],
      },
      include: {
        user: { select: SAFE_USER_SELECT },
      },
    });

    if (!student) {
      throw new NotFoundException('دانش‌آموز مورد نظر یافت نشد');
    }

    if (currentUser) {
      if (currentUser.role === Role.SUPER_ADMIN) {
        // Allowed
      } else if (currentUser.role === Role.STUDENT) {
        const studentProfileId = currentUser.studentProfile?.id;
        if (student.id !== studentProfileId && student.userId !== currentUser.id) {
          throw new ForbiddenException('شما فقط مجاز به مشاهده اطلاعات خود هستید');
        }
      } else if (currentUser.role === Role.COUNSELOR) {
        const counselorProfileId = currentUser.counselorProfile?.id;
        if (student.counselorId && student.counselorId !== counselorProfileId) {
          throw new ForbiddenException('این دانش‌آموز به شما اختصاص داده نشده است');
        }
      } else if (currentUser.role === Role.SCHOOL_ADMIN || currentUser.role === Role.VICE_PRINCIPAL) {
        const targetSchoolId = student.schoolId || student.user.schoolId;
        if (targetSchoolId && currentUser.schoolId && targetSchoolId !== currentUser.schoolId) {
          throw new ForbiddenException('دسترسی غیرمجاز به دانش‌آموز مدرسه دیگر');
        }
      } else {
        throw new ForbiddenException('نقش شما مجاز به این عملیات نیست');
      }
    }

    return student;
  }

  /**
   * Phase 9.2: Real-time progress metrics for a student
   */
  async getStudentProgress(studentId: string, currentUser?: any) {
    const student = await this.resolveAndVerifyStudent(studentId, currentUser);

    const plans = await this.prisma.studyPlan.findMany({
      where: { studentId: student.id },
      include: {
        items: {
          include: {
            course: { select: { id: true, name: true, code: true } },
            workReports: { select: { id: true, reportDate: true, durationMinutes: true, activity: true } },
          },
          orderBy: [{ dayOfWeek: 'asc' }, { scheduledTime: 'asc' }],
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const activePlan = plans.find((p) => p.status === StudyPlanStatus.ACTIVE) || plans[0] || null;
    const items = activePlan ? activePlan.items : [];

    const statusDistribution: Record<string, number> = {
      COMPLETED: 0,
      IN_PROGRESS: 0,
      TODO: 0,
      MISSED: 0,
    };

    let totalStudyMinutes = 0;
    let totalPlannedMinutes = 0;

    for (const item of items) {
      const s = item.status || (item.isCompleted ? StudyPlanItemStatus.COMPLETED : StudyPlanItemStatus.TODO);
      if (statusDistribution[s] !== undefined) {
        statusDistribution[s]++;
      } else {
        statusDistribution.TODO++;
      }
      totalPlannedMinutes += item.durationMinutes || 0;
      if (s === StudyPlanItemStatus.COMPLETED || item.isCompleted) {
        totalStudyMinutes += item.durationMinutes || 0;
      }
    }

    const totalActivities = items.length;
    const completedActivities = statusDistribution.COMPLETED;
    const overallCompletionRate =
      totalActivities > 0 ? Math.round((completedActivities / totalActivities) * 100) : 0;

    // 7-day Persian schedule summary
    const weeklySchedule = PERSIAN_DAY_NAMES.map((dayName, dayIndex) => {
      const dayItems = items.filter((i) => i.dayOfWeek === dayIndex);
      const comp = dayItems.filter((i) => i.status === StudyPlanItemStatus.COMPLETED || i.isCompleted).length;
      const inProg = dayItems.filter((i) => i.status === StudyPlanItemStatus.IN_PROGRESS).length;
      const todo = dayItems.filter((i) => i.status === StudyPlanItemStatus.TODO).length;
      const missed = dayItems.filter((i) => i.status === StudyPlanItemStatus.MISSED).length;
      const pct = dayItems.length > 0 ? Math.round((comp / dayItems.length) * 100) : 0;

      return {
        dayIndex,
        dayName,
        total: dayItems.length,
        completed: comp,
        inProgress: inProg,
        todo,
        missed,
        percentage: pct,
      };
    });

    const todayDayOfWeek = this.getTodayDayOfWeek();
    const todayStats = weeklySchedule[todayDayOfWeek];

    return {
      student: {
        id: student.id,
        firstName: student.user.firstName,
        lastName: student.user.lastName,
        gradeLevel: student.gradeLevel,
      },
      activePlan: activePlan
        ? {
            id: activePlan.id,
            title: activePlan.title,
            status: activePlan.status,
            startDate: activePlan.startDate,
            endDate: activePlan.endDate,
          }
        : null,
      summary: {
        totalActivities,
        completedActivities,
        completionRate: overallCompletionRate,
        totalStudyMinutes,
        totalPlannedMinutes,
        statusDistribution,
      },
      today: {
        dayIndex: todayDayOfWeek,
        dayName: PERSIAN_DAY_NAMES[todayDayOfWeek],
        ...todayStats,
      },
      weeklySchedule,
    };
  }

  /**
   * Phase 9.2: Student Daily Plan
   * Retrieves today's (or given date's) scheduled activities sorted by time
   */
  async getStudentDailyPlan(studentId: string, dateStr?: string, currentUser?: any) {
    const student = await this.resolveAndVerifyStudent(studentId, currentUser);

    let targetDate = new Date();
    if (dateStr) {
      const parsed = new Date(dateStr);
      if (!isNaN(parsed.getTime())) {
        targetDate = parsed;
      }
    }

    const jsDay = targetDate.getDay();
    const targetDayOfWeek = (jsDay + 1) % 7;
    const targetDateISO = targetDate.toISOString().slice(0, 10);

    // Find student's active plan(s)
    const activePlans = await this.prisma.studyPlan.findMany({
      where: {
        studentId: student.id,
        status: StudyPlanStatus.ACTIVE,
      },
      include: {
        items: {
          where: {
            OR: [
              { dayOfWeek: targetDayOfWeek },
              {
                scheduledDate: {
                  gte: new Date(`${targetDateISO}T00:00:00.000Z`),
                  lte: new Date(`${targetDateISO}T23:59:59.999Z`),
                },
              },
            ],
          },
          include: {
            course: { select: { id: true, name: true, code: true } },
            workReports: {
              select: { id: true, reportDate: true, durationMinutes: true, activity: true, description: true },
            },
          },
          orderBy: [{ scheduledTime: 'asc' }],
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const items = activePlans.flatMap((p) =>
      p.items.map((i) => ({
        ...i,
        planTitle: p.title,
      })),
    );

    items.sort((a, b) => (a.scheduledTime || '99:99').localeCompare(b.scheduledTime || '99:99'));

    const summary = {
      total: items.length,
      completed: items.filter((i) => i.status === StudyPlanItemStatus.COMPLETED || i.isCompleted).length,
      inProgress: items.filter((i) => i.status === StudyPlanItemStatus.IN_PROGRESS).length,
      todo: items.filter((i) => i.status === StudyPlanItemStatus.TODO).length,
      missed: items.filter((i) => i.status === StudyPlanItemStatus.MISSED).length,
    };

    return {
      date: targetDateISO,
      dayOfWeek: targetDayOfWeek,
      dayName: PERSIAN_DAY_NAMES[targetDayOfWeek],
      items,
      summary,
      completionRate: summary.total > 0 ? Math.round((summary.completed / summary.total) * 100) : 0,
    };
  }

  /**
   * Phase 9.2: Student Weekly Plan
   * Retrieves full 7-day schedule (شنبه تا جمعه) grouped by day
   */
  async getStudentWeeklyPlan(studentId: string, currentUser?: any) {
    const student = await this.resolveAndVerifyStudent(studentId, currentUser);

    const activePlans = await this.prisma.studyPlan.findMany({
      where: {
        studentId: student.id,
        status: StudyPlanStatus.ACTIVE,
      },
      include: {
        items: {
          include: {
            course: { select: { id: true, name: true, code: true } },
            workReports: {
              select: { id: true, reportDate: true, durationMinutes: true, activity: true, description: true },
            },
          },
          orderBy: [{ scheduledTime: 'asc' }],
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const activePlan = activePlans[0] || null;
    const allItems = activePlans.flatMap((p) => p.items);

    const days = PERSIAN_DAY_NAMES.map((dayName, dayIndex) => {
      const dayItems = allItems.filter((item) => item.dayOfWeek === dayIndex);
      dayItems.sort((a, b) => (a.scheduledTime || '99:99').localeCompare(b.scheduledTime || '99:99'));

      const completed = dayItems.filter((i) => i.status === StudyPlanItemStatus.COMPLETED || i.isCompleted).length;
      return {
        dayIndex,
        dayName,
        items: dayItems,
        total: dayItems.length,
        completed,
        percentage: dayItems.length > 0 ? Math.round((completed / dayItems.length) * 100) : 0,
      };
    });

    const totalActivities = allItems.length;
    const totalCompleted = allItems.filter((i) => i.status === StudyPlanItemStatus.COMPLETED || i.isCompleted).length;

    return {
      student: {
        id: student.id,
        firstName: student.user.firstName,
        lastName: student.user.lastName,
      },
      activePlan: activePlan
        ? {
            id: activePlan.id,
            title: activePlan.title,
            status: activePlan.status,
            startDate: activePlan.startDate,
            endDate: activePlan.endDate,
          }
        : null,
      days,
      summary: {
        totalActivities,
        totalCompleted,
        completionRate: totalActivities > 0 ? Math.round((totalCompleted / totalActivities) * 100) : 0,
      },
    };
  }
}

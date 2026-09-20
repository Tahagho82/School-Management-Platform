import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { Role, TaskStatus, TaskPriority, AuditAction, AuditResource } from '@prisma/client';
import { AuditLogService } from '../audit-logs/audit-logs.service';
import { parsePagination, paginateResponse } from '../../common/utils/pagination.util';

@Injectable()
export class TasksService {
  constructor(
    private prisma: PrismaService,
    private auditLogService: AuditLogService,
  ) {}

  async create(dto: CreateTaskDto, creatorId: string, userSchoolId?: string | null) {
    const effectiveSchoolId = dto.schoolId || userSchoolId;
    if (!effectiveSchoolId) {
      throw new ForbiddenException('تسک باید متعلق به یک مدرسه مشخص باشد');
    }

    const task = await this.prisma.task.create({
      data: {
        title: dto.title,
        description: dto.description,
        assigneeId: dto.assigneeId,
        creatorId: creatorId,
        schoolId: effectiveSchoolId,
        priority: dto.priority || TaskPriority.MEDIUM,
        dueDate: dto.dueDate ? new Date(dto.dueDate) : undefined,
        status: TaskStatus.TODO,
      },
      include: {
        creator: {
          select: { id: true, firstName: true, lastName: true, role: true },
        },
        assignee: {
          select: { id: true, firstName: true, lastName: true, role: true },
        },
        school: {
          select: { id: true, name: true },
        },
      },
    });

    await this.auditLogService.log({
      actorUserId: creatorId,
      schoolId: effectiveSchoolId,
      action: AuditAction.CREATE,
      resource: AuditResource.TASK,
      resourceId: task.id,
      success: true,
      metadata: { title: task.title },
    });

    return task;
  }

  async findAll(
    user: any,
    filter?: {
      status?: TaskStatus;
      priority?: TaskPriority;
      view?: 'assigned' | 'created' | 'all';
      search?: string;
      page?: number | string;
      limit?: number | string;
      sortBy?: string;
      sortOrder?: 'asc' | 'desc';
    },
  ) {
    const where: any = {};

    if (user.role === Role.SUPER_ADMIN) {
      // Super admin can see all
    } else if (user.role === Role.SCHOOL_ADMIN) {
      where.schoolId = user.schoolId;
    } else {
      // Teachers, Counselors, Students, Vice Principals see tasks assigned to them or created by them
      if (filter?.view === 'created') {
        where.creatorId = user.id;
      } else if (filter?.view === 'assigned') {
        where.assigneeId = user.id;
      } else {
        where.OR = [{ assigneeId: user.id }, { creatorId: user.id }];
      }
    }

    if (filter?.status) {
      where.status = filter.status;
    }

    if (filter?.priority) {
      where.priority = filter.priority;
    }

    if (filter?.search) {
      const searchCondition = [
        { title: { contains: filter.search, mode: 'insensitive' } },
        { description: { contains: filter.search, mode: 'insensitive' } },
      ];
      if (where.OR) {
        where.AND = [{ OR: where.OR }, { OR: searchCondition }];
        delete where.OR;
      } else {
        where.OR = searchCondition;
      }
    }

    const { isPaginated, page, limit, skip } = parsePagination(filter || {});

    let orderBy: any = [{ priority: 'desc' }, { createdAt: 'desc' }];
    if (filter?.sortBy) {
      const allowed = ['createdAt', 'dueDate', 'priority', 'status', 'title'];
      if (allowed.includes(filter.sortBy)) {
        orderBy = { [filter.sortBy]: filter.sortOrder === 'asc' ? 'asc' : 'desc' };
      }
    }

    const [total, tasks] = await Promise.all([
      isPaginated ? this.prisma.task.count({ where }) : Promise.resolve(0),
      this.prisma.task.findMany({
        where,
        include: {
          creator: {
            select: { id: true, firstName: true, lastName: true, role: true },
          },
          assignee: {
            select: { id: true, firstName: true, lastName: true, role: true },
          },
          school: {
            select: { id: true, name: true },
          },
        },
        orderBy,
        skip: isPaginated ? skip : undefined,
        take: isPaginated ? limit : undefined,
      }),
    ]);

    return paginateResponse(tasks, total || tasks.length, page, limit, isPaginated);
  }

  async findOne(id: string, user: any) {
    const task = await this.prisma.task.findUnique({
      where: { id },
      include: {
        creator: { select: { id: true, firstName: true, lastName: true, role: true } },
        assignee: { select: { id: true, firstName: true, lastName: true, role: true } },
        school: { select: { id: true, name: true } },
      },
    });

    if (!task) {
      throw new NotFoundException('تسک مورد نظر یافت نشد');
    }

    if (user.role === Role.SUPER_ADMIN) {
      return task;
    }

    if (user.role === Role.SCHOOL_ADMIN || user.role === Role.VICE_PRINCIPAL) {
      if (task.schoolId !== user.schoolId) {
        throw new ForbiddenException('دسترسی غیرمجاز به تسک مدرسه دیگر');
      }
      return task;
    }

    if (task.schoolId !== user.schoolId || (task.assigneeId !== user.id && task.creatorId !== user.id)) {
      throw new ForbiddenException('شما دسترسی مشاهده این تسک را ندارید');
    }

    return task;
  }

  async update(id: string, dto: UpdateTaskDto, user: any) {
    const task = await this.prisma.task.findUnique({ where: { id } });
    if (!task) {
      throw new NotFoundException('تسک مورد نظر یافت نشد');
    }

    let isAuthorized = false;
    if (user.role === Role.SUPER_ADMIN) {
      isAuthorized = true;
    } else if (user.role === Role.SCHOOL_ADMIN) {
      isAuthorized = !!user.schoolId && task.schoolId === user.schoolId;
    } else {
      isAuthorized = task.creatorId === user.id;
    }

    if (!isAuthorized) {
      throw new ForbiddenException('شما دسترسی لازم برای ویرایش این تسک را ندارید');
    }

    let completedAt = undefined;
    if (dto.status) {
      completedAt = dto.status === TaskStatus.COMPLETED ? new Date() : null;
    }

    const updated = await this.prisma.task.update({
      where: { id },
      data: {
        title: dto.title,
        description: dto.description,
        assigneeId: dto.assigneeId,
        priority: dto.priority,
        status: dto.status,
        dueDate: dto.dueDate ? new Date(dto.dueDate) : undefined,
        completedAt,
      },
      include: {
        creator: { select: { id: true, firstName: true, lastName: true, role: true } },
        assignee: { select: { id: true, firstName: true, lastName: true, role: true } },
        school: { select: { id: true, name: true } },
      },
    });

    await this.auditLogService.log({
      actorUserId: user.id,
      schoolId: task.schoolId,
      action: AuditAction.UPDATE,
      resource: AuditResource.TASK,
      resourceId: id,
      success: true,
      metadata: { title: updated.title, updatedFields: Object.keys(dto) },
    });

    return updated;
  }

  async updateStatus(
    taskId: string,
    status: TaskStatus,
    userId: string,
    role: Role,
    userSchoolId?: string | null,
  ) {
    const task = await this.prisma.task.findUnique({ where: { id: taskId } });
    if (!task) {
      throw new NotFoundException('تسک مورد نظر یافت نشد');
    }

    let isAuthorized = false;
    if (role === Role.SUPER_ADMIN) {
      isAuthorized = true;
    } else if (role === Role.SCHOOL_ADMIN) {
      isAuthorized = !!userSchoolId && task.schoolId === userSchoolId;
    } else {
      isAuthorized = task.assigneeId === userId || task.creatorId === userId;
    }

    if (!isAuthorized) {
      throw new ForbiddenException('شما دسترسی لازم برای تغییر وضعیت این تسک را ندارید');
    }

    const completedAt = status === TaskStatus.COMPLETED ? new Date() : null;

    const updated = await this.prisma.task.update({
      where: { id: taskId },
      data: {
        status,
        completedAt,
      },
      include: {
        creator: { select: { id: true, firstName: true, lastName: true, role: true } },
        assignee: { select: { id: true, firstName: true, lastName: true, role: true } },
      },
    });

    await this.auditLogService.log({
      actorUserId: userId,
      schoolId: task.schoolId,
      action: AuditAction.UPDATE,
      resource: AuditResource.TASK,
      resourceId: taskId,
      success: true,
      metadata: { status },
    });

    return updated;
  }

  async delete(taskId: string, userId: string, role: Role, userSchoolId?: string | null) {
    const task = await this.prisma.task.findUnique({ where: { id: taskId } });
    if (!task) {
      throw new NotFoundException('تسک مورد نظر یافت نشد');
    }

    let isAuthorized = false;
    if (role === Role.SUPER_ADMIN) {
      isAuthorized = true;
    } else if (role === Role.SCHOOL_ADMIN) {
      isAuthorized = !!userSchoolId && task.schoolId === userSchoolId;
    } else {
      isAuthorized = task.creatorId === userId;
    }

    if (!isAuthorized) {
      throw new ForbiddenException('شما دسترسی لازم برای حذف این تسک را ندارید');
    }

    await this.prisma.task.delete({ where: { id: taskId } });

    await this.auditLogService.log({
      actorUserId: userId,
      schoolId: task.schoolId,
      action: AuditAction.DELETE,
      resource: AuditResource.TASK,
      resourceId: taskId,
      success: true,
      metadata: { title: task.title },
    });

    return { message: 'تسک با موفقیت حذف شد', deleted: true };
  }

  async bulkDelete(ids: string[], userId: string, role: Role, userSchoolId?: string | null) {
    if (!ids || ids.length === 0) {
      throw new BadRequestException('حداقل یک شناسه باید ارسال شود');
    }
    const uniqueIds = Array.from(new Set(ids));

    const tasks = await this.prisma.task.findMany({
      where: { id: { in: uniqueIds } },
    });

    if (tasks.length !== uniqueIds.length) {
      throw new NotFoundException('یک یا چند تسک انتخاب‌شده در سامانه یافت نشد');
    }

    if (role === Role.SUPER_ADMIN) {
      // Allowed
    } else if (role === Role.SCHOOL_ADMIN) {
      const outOfScope = tasks.some((t) => t.schoolId !== userSchoolId);
      if (outOfScope) {
        throw new ForbiddenException('عملیات گروهی لغو شد: شما مجاز به حذف تسک‌های مدرسه دیگر نیستید');
      }
    } else {
      const notCreator = tasks.some((t) => t.creatorId !== userId);
      if (notCreator) {
        throw new ForbiddenException('شما فقط مجاز به حذف تسک‌های ایجادشده توسط خود هستید');
      }
    }

    await this.prisma.task.deleteMany({
      where: { id: { in: uniqueIds } },
    });

    const schoolId = tasks[0]?.schoolId || userSchoolId || null;

    await this.auditLogService.log({
      actorUserId: userId,
      schoolId,
      action: AuditAction.DELETE,
      resource: AuditResource.TASK,
      resourceId: uniqueIds[0],
      success: true,
      metadata: { bulk: true, count: uniqueIds.length, taskIds: uniqueIds },
    });

    return {
      success: true,
      count: uniqueIds.length,
      message: `${uniqueIds.length} تسک با موفقیت حذف شدند`,
    };
  }
}

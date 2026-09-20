import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { AuditLogService } from '../audit-logs/audit-logs.service';
import {
  DayOfWeek,
  Role,
  ClassSessionStatus,
  AuditAction,
  AuditResource,
  TaskStatus,
  ExamStatus,
} from '@prisma/client';
import { SAFE_USER_SELECT } from '../../common/utils/user-select.util';
import { CreateScheduleDto } from './dto/create-schedule.dto';
import { UpdateScheduleDto } from './dto/update-schedule.dto';
import { GenerateSessionsDto } from './dto/generate-sessions.dto';
import { CreateSessionDto } from './dto/create-session.dto';
import { UpdateSessionDto } from './dto/update-session.dto';
import { QueryCalendarDto } from './dto/query-calendar.dto';

@Injectable()
export class SchedulingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogService: AuditLogService,
  ) {}

  // -------------------------------------------------------------
  // CONFLICT DETECTION ENGINE
  // -------------------------------------------------------------
  async checkConflict(
    schoolId: string,
    params: {
      classId: string;
      teacherId: string;
      dayOfWeek: DayOfWeek;
      startTime: string;
      endTime: string;
      room?: string;
      academicYear: string;
    },
    excludeScheduleId?: string,
  ): Promise<void> {
    if (params.startTime >= params.endTime) {
      throw new BadRequestException('زمان شروع کلاس باید قبل از زمان پایان باشد');
    }

    // Active schedules for the same school, day of week, and academic year
    const existingSchedules = await this.prisma.schedule.findMany({
      where: {
        schoolId,
        academicYear: params.academicYear,
        dayOfWeek: params.dayOfWeek,
        isActive: true,
        ...(excludeScheduleId ? { id: { not: excludeScheduleId } } : {}),
      },
      include: {
        teacher: { include: { user: { select: SAFE_USER_SELECT } } },
        class: true,
        course: true,
      },
    });

    for (const schedule of existingSchedules) {
      // Overlap condition: s1 < e2 && s2 < e1
      const isOverlapping =
        params.startTime < schedule.endTime && schedule.startTime < params.endTime;

      if (isOverlapping) {
        // 1. Teacher Conflict
        if (schedule.teacherId === params.teacherId) {
          const teacherName = schedule.teacher?.user
            ? `${schedule.teacher.user.firstName} ${schedule.teacher.user.lastName}`
            : 'دبیر';
          throw new ConflictException(
            `تداخل زمانی: ${teacherName} در روز مورد نظر در ساعت ${schedule.startTime} تا ${schedule.endTime} در کلاس ${schedule.class.name} مشغول به تدریس است`,
          );
        }

        // 2. Class Conflict
        if (schedule.classId === params.classId) {
          throw new ConflictException(
            `تداخل زمانی: کلاس ${schedule.class.name} در ساعت ${schedule.startTime} تا ${schedule.endTime} دارای درس ${schedule.course.name} است`,
          );
        }

        // 3. Room Conflict
        if (
          params.room &&
          params.room.trim() !== '' &&
          schedule.room &&
          schedule.room.trim().toLowerCase() === params.room.trim().toLowerCase()
        ) {
          throw new ConflictException(
            `تداخل مکانی: اتاق/کلاس فیزیکی "${params.room}" در ساعت ${schedule.startTime} تا ${schedule.endTime} توسط کلاس دیگری رزرو شده است`,
          );
        }
      }
    }
  }

  // -------------------------------------------------------------
  // SCHEDULE CRUD
  // -------------------------------------------------------------
  async createSchedule(dto: CreateScheduleDto, user: any) {
    const schoolId =
      user.role === Role.SUPER_ADMIN ? dto.schoolId || user.schoolId : user.schoolId;

    if (!schoolId) {
      throw new ForbiddenException('شناسه مدرسه مشخص نشده است');
    }

    // Verify class, course, and teacher belong to this school
    const [cls, course, teacher] = await Promise.all([
      this.prisma.class.findFirst({ where: { id: dto.classId, schoolId } }),
      this.prisma.course.findFirst({ where: { id: dto.courseId, schoolId } }),
      this.prisma.teacherProfile.findFirst({ where: { id: dto.teacherId, schoolId } }),
    ]);

    if (!cls) throw new NotFoundException('کلاس مورد نظر در این مدرسه یافت نشد');
    if (!course) throw new NotFoundException('درس مورد نظر در این مدرسه یافت نشد');
    if (!teacher) throw new NotFoundException('پروفایل دبیر در این مدرسه یافت نشد');

    // Run conflict detection
    await this.checkConflict(schoolId, {
      classId: dto.classId,
      teacherId: dto.teacherId,
      dayOfWeek: dto.dayOfWeek,
      startTime: dto.startTime,
      endTime: dto.endTime,
      room: dto.room,
      academicYear: dto.academicYear,
    });

    const schedule = await this.prisma.schedule.create({
      data: {
        schoolId,
        classId: dto.classId,
        courseId: dto.courseId,
        teacherId: dto.teacherId,
        dayOfWeek: dto.dayOfWeek,
        startTime: dto.startTime,
        endTime: dto.endTime,
        room: dto.room?.trim() || null,
        academicYear: dto.academicYear,
        isActive: dto.isActive !== undefined ? dto.isActive : true,
      },
      include: {
        class: true,
        course: true,
        teacher: { include: { user: { select: SAFE_USER_SELECT } } },
      },
    });

    await this.auditLogService.log({
      actorUserId: user.id,
      action: AuditAction.CREATE,
      resource: AuditResource.SCHEDULE,
      resourceId: schedule.id,
      schoolId,
      metadata: {
        classId: dto.classId,
        courseId: dto.courseId,
        teacherId: dto.teacherId,
        dayOfWeek: dto.dayOfWeek,
        time: `${dto.startTime}-${dto.endTime}`,
      },
    });

    return schedule;
  }

  async findAllSchedules(query: any, user: any) {
    const where: any = {};

    // Multi-tenant scoping
    if (user.role === Role.SUPER_ADMIN) {
      if (query.schoolId) where.schoolId = query.schoolId;
    } else {
      where.schoolId = user.schoolId;
    }

    // Role-specific scoping
    if (user.role === Role.TEACHER) {
      where.teacherId = user.teacherProfile?.id;
    } else if (user.role === Role.STUDENT) {
      const enrollments = await this.prisma.enrollment.findMany({
        where: { studentId: user.studentProfile?.id },
        select: { classId: true },
      });
      where.classId = { in: enrollments.map((e) => e.classId) };
    } else if (user.role === Role.COUNSELOR) {
      const counselorStudents = await this.prisma.studentProfile.findMany({
        where: { counselorId: user.counselorProfile?.id },
        select: { enrollments: { select: { classId: true } } },
      });
      const classIds = new Set<string>();
      counselorStudents.forEach((cs) => {
        cs.enrollments.forEach((e) => classIds.add(e.classId));
      });
      where.classId = { in: Array.from(classIds) };
    } else if (user.role === Role.PARENT) {
      const parentStudents = await this.prisma.parentStudent.findMany({
        where: { parentId: user.parentProfile?.id },
        select: {
          student: {
            select: {
              enrollments: { select: { classId: true } },
            },
          },
        },
      });
      const classIds = new Set<string>();
      parentStudents.forEach((ps) => {
        ps.student?.enrollments.forEach((e) => classIds.add(e.classId));
      });
      where.classId = { in: Array.from(classIds) };
    }

    // Safe Filters: only narrow down allowed scope, never widen or escape role boundaries
    if (query.classId) {
      if (user.role === Role.STUDENT || user.role === Role.PARENT || user.role === Role.COUNSELOR) {
        const allowedClassIds: string[] = where.classId?.in || [];
        where.classId = allowedClassIds.includes(query.classId) ? query.classId : '__NONE__';
      } else {
        where.classId = query.classId;
      }
    }
    if (query.teacherId) {
      if (user.role === Role.TEACHER) {
        where.teacherId = user.teacherProfile?.id || '__NONE__';
      } else {
        where.teacherId = query.teacherId;
      }
    }
    if (query.courseId) where.courseId = query.courseId;
    if (query.dayOfWeek) where.dayOfWeek = query.dayOfWeek;
    if (query.academicYear) where.academicYear = query.academicYear;
    if (query.isActive !== undefined) where.isActive = query.isActive === 'true' || query.isActive === true;

    return this.prisma.schedule.findMany({
      where,
      include: {
        class: true,
        course: true,
        teacher: { include: { user: { select: SAFE_USER_SELECT } } },
      },
      orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }],
    });
  }

  async findScheduleById(id: string, user: any) {
    const schedule = await this.prisma.schedule.findUnique({
      where: { id },
      include: {
        class: true,
        course: true,
        teacher: { include: { user: { select: SAFE_USER_SELECT } } },
      },
    });

    if (!schedule) {
      throw new NotFoundException('برنامه هفتگی مورد نظر یافت نشد');
    }

    if (user.role !== Role.SUPER_ADMIN && schedule.schoolId !== user.schoolId) {
      throw new ForbiddenException('دسترسی به برنامه مدرسه دیگر مجاز نمی‌باشد');
    }

    return schedule;
  }

  async updateSchedule(id: string, dto: UpdateScheduleDto, user: any) {
    const existing = await this.findScheduleById(id, user);

    if (user.role !== Role.SUPER_ADMIN && user.role !== Role.SCHOOL_ADMIN) {
      throw new ForbiddenException('شما مجوز ویرایش برنامه هفتگی را ندارید');
    }

    const schoolId = existing.schoolId;
    const classId = dto.classId || existing.classId;
    const teacherId = dto.teacherId || existing.teacherId;
    const dayOfWeek = dto.dayOfWeek || existing.dayOfWeek;
    const startTime = dto.startTime || existing.startTime;
    const endTime = dto.endTime || existing.endTime;
    const room = dto.room !== undefined ? dto.room : existing.room;
    const academicYear = dto.academicYear || existing.academicYear;

    await this.checkConflict(
      schoolId,
      {
        classId,
        teacherId,
        dayOfWeek,
        startTime,
        endTime,
        room: room || undefined,
        academicYear,
      },
      id,
    );

    const updated = await this.prisma.schedule.update({
      where: { id },
      data: {
        ...(dto.classId ? { classId: dto.classId } : {}),
        ...(dto.courseId ? { courseId: dto.courseId } : {}),
        ...(dto.teacherId ? { teacherId: dto.teacherId } : {}),
        ...(dto.dayOfWeek ? { dayOfWeek: dto.dayOfWeek } : {}),
        ...(dto.startTime ? { startTime: dto.startTime } : {}),
        ...(dto.endTime ? { endTime: dto.endTime } : {}),
        ...(dto.room !== undefined ? { room: dto.room?.trim() || null } : {}),
        ...(dto.academicYear ? { academicYear: dto.academicYear } : {}),
        ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
      },
      include: {
        class: true,
        course: true,
        teacher: { include: { user: { select: SAFE_USER_SELECT } } },
      },
    });

    await this.auditLogService.log({
      actorUserId: user.id,
      action: AuditAction.UPDATE,
      resource: AuditResource.SCHEDULE,
      resourceId: id,
      schoolId,
      metadata: { dto },
    });

    return updated;
  }

  async deleteSchedule(id: string, user: any) {
    const existing = await this.findScheduleById(id, user);

    if (user.role !== Role.SUPER_ADMIN && user.role !== Role.SCHOOL_ADMIN) {
      throw new ForbiddenException('شما مجوز حذف برنامه هفتگی را ندارید');
    }

    await this.prisma.schedule.delete({
      where: { id },
    });

    await this.auditLogService.log({
      actorUserId: user.id,
      action: AuditAction.DELETE,
      resource: AuditResource.SCHEDULE,
      resourceId: id,
      schoolId: existing.schoolId,
    });

    return { success: true, message: 'برنامه هفتگی با موفقیت حذف شد' };
  }

  // -------------------------------------------------------------
  // CLASS SESSIONS GENERATION & MANAGEMENT
  // -------------------------------------------------------------
  private mapJsDayToDayOfWeek(dayIndex: number): DayOfWeek {
    // JS getDay(): 0: Sunday, 1: Monday, 2: Tuesday, 3: Wednesday, 4: Thursday, 5: Friday, 6: Saturday
    switch (dayIndex) {
      case 6:
        return DayOfWeek.SATURDAY;
      case 0:
        return DayOfWeek.SUNDAY;
      case 1:
        return DayOfWeek.MONDAY;
      case 2:
        return DayOfWeek.TUESDAY;
      case 3:
        return DayOfWeek.WEDNESDAY;
      case 4:
        return DayOfWeek.THURSDAY;
      case 5:
        return DayOfWeek.FRIDAY;
      default:
        return DayOfWeek.SATURDAY;
    }
  }

  async generateSessions(dto: GenerateSessionsDto, user: any) {
    const schoolId =
      user.role === Role.SUPER_ADMIN ? dto.schoolId || user.schoolId : user.schoolId;

    if (!schoolId) {
      throw new ForbiddenException('شناسه مدرسه مشخص نشده است');
    }

    if (user.role !== Role.SUPER_ADMIN && user.role !== Role.SCHOOL_ADMIN) {
      throw new ForbiddenException('شما مجوز تولید جلسات کلاسی را ندارید');
    }

    const startDate = new Date(dto.startDate);
    const endDate = new Date(dto.endDate);

    if (startDate > endDate) {
      throw new BadRequestException('تاریخ شروع باید قبل یا مساوی تاریخ پایان باشد');
    }

    const schedules = await this.prisma.schedule.findMany({
      where: {
        schoolId,
        isActive: true,
        ...(dto.classId ? { classId: dto.classId } : {}),
        ...(dto.academicYear ? { academicYear: dto.academicYear } : {}),
      },
    });

    let generatedCount = 0;
    let existingCount = 0;
    let totalEvaluated = 0;

    const schedulesByDay = new Map<DayOfWeek, typeof schedules>();
    for (const s of schedules) {
      const list = schedulesByDay.get(s.dayOfWeek) || [];
      list.push(s);
      schedulesByDay.set(s.dayOfWeek, list);
    }

    const cur = new Date(startDate);
    // Loop through each calendar day
    while (cur <= endDate) {
      const jsDay = cur.getDay();
      const dayEnum = this.mapJsDayToDayOfWeek(jsDay);
      const matchingSchedules = schedulesByDay.get(dayEnum) || [];

      // Normalized midnight UTC date
      const sessionDate = new Date(Date.UTC(cur.getFullYear(), cur.getMonth(), cur.getDate()));

      for (const schedule of matchingSchedules) {
        totalEvaluated++;
        // Deduplication check via scheduleId + sessionDate
        const existingSession = await this.prisma.classSession.findUnique({
          where: {
            scheduleId_sessionDate: {
              scheduleId: schedule.id,
              sessionDate,
            },
          },
        });

        if (existingSession) {
          existingCount++;
        } else {
          await this.prisma.classSession.create({
            data: {
              schoolId,
              scheduleId: schedule.id,
              classId: schedule.classId,
              courseId: schedule.courseId,
              teacherId: schedule.teacherId,
              sessionDate,
              startTime: schedule.startTime,
              endTime: schedule.endTime,
              room: schedule.room,
              status: ClassSessionStatus.SCHEDULED,
              topic: 'جلسه کلاسی برنامه‌ریزی‌شده',
            },
          });
          generatedCount++;
        }
      }

      cur.setDate(cur.getDate() + 1);
    }

    await this.auditLogService.log({
      actorUserId: user.id,
      action: AuditAction.CREATE,
      resource: AuditResource.CLASS_SESSION,
      schoolId,
      metadata: {
        startDate: dto.startDate,
        endDate: dto.endDate,
        generatedCount,
        existingCount,
        totalEvaluated,
      },
    });

    return {
      success: true,
      message: `${generatedCount} جلسه با موفقیت ایجاد شد (${existingCount} جلسه از قبل وجود داشت)`,
      generatedCount,
      existingCount,
      totalEvaluated,
    };
  }

  async createSession(dto: CreateSessionDto, user: any) {
    const schoolId =
      user.role === Role.SUPER_ADMIN ? dto.schoolId || user.schoolId : user.schoolId;

    if (!schoolId) {
      throw new ForbiddenException('شناسه مدرسه مشخص نشده است');
    }

    // Teacher can only create session for own teacher profile
    if (user.role === Role.TEACHER && user.teacherProfile?.id !== dto.teacherId) {
      throw new ForbiddenException('دبیر فقط می‌تواند برای خود جلسه ایجاد کند');
    }

    const sessionDate = new Date(dto.sessionDate);
    const normalizedDate = new Date(
      Date.UTC(sessionDate.getFullYear(), sessionDate.getMonth(), sessionDate.getDate()),
    );

    const session = await this.prisma.classSession.create({
      data: {
        schoolId,
        classId: dto.classId,
        courseId: dto.courseId,
        teacherId: dto.teacherId,
        sessionDate: normalizedDate,
        startTime: dto.startTime,
        endTime: dto.endTime,
        room: dto.room?.trim() || null,
        status: dto.status || ClassSessionStatus.SCHEDULED,
        topic: dto.topic?.trim() || null,
        notes: dto.notes?.trim() || null,
        scheduleId: dto.scheduleId || null,
      },
      include: {
        class: true,
        course: true,
        teacher: { include: { user: { select: SAFE_USER_SELECT } } },
      },
    });

    await this.auditLogService.log({
      actorUserId: user.id,
      action: AuditAction.CREATE,
      resource: AuditResource.CLASS_SESSION,
      resourceId: session.id,
      schoolId,
      metadata: { sessionDate: dto.sessionDate, startTime: dto.startTime },
    });

    return session;
  }

  async findAllSessions(query: any, user: any) {
    const where: any = {};

    if (user.role === Role.SUPER_ADMIN) {
      if (query.schoolId) where.schoolId = query.schoolId;
    } else {
      where.schoolId = user.schoolId;
    }

    if (user.role === Role.TEACHER) {
      where.teacherId = user.teacherProfile?.id;
    } else if (user.role === Role.STUDENT) {
      const enrollments = await this.prisma.enrollment.findMany({
        where: { studentId: user.studentProfile?.id },
        select: { classId: true },
      });
      where.classId = { in: enrollments.map((e) => e.classId) };
    } else if (user.role === Role.COUNSELOR) {
      const counselorStudents = await this.prisma.studentProfile.findMany({
        where: { counselorId: user.counselorProfile?.id },
        select: { enrollments: { select: { classId: true } } },
      });
      const classIds = new Set<string>();
      counselorStudents.forEach((cs) => {
        cs.enrollments.forEach((e) => classIds.add(e.classId));
      });
      where.classId = { in: Array.from(classIds) };
    } else if (user.role === Role.PARENT) {
      const parentStudents = await this.prisma.parentStudent.findMany({
        where: { parentId: user.parentProfile?.id },
        select: {
          student: {
            select: {
              enrollments: { select: { classId: true } },
            },
          },
        },
      });
      const classIds = new Set<string>();
      parentStudents.forEach((ps) => {
        ps.student?.enrollments.forEach((e) => classIds.add(e.classId));
      });
      where.classId = { in: Array.from(classIds) };
    }

    // Safe Filters
    if (query.classId) {
      if (user.role === Role.STUDENT || user.role === Role.PARENT || user.role === Role.COUNSELOR) {
        const allowedClassIds: string[] = where.classId?.in || [];
        where.classId = allowedClassIds.includes(query.classId) ? query.classId : '__NONE__';
      } else {
        where.classId = query.classId;
      }
    }
    if (query.teacherId) {
      if (user.role === Role.TEACHER) {
        where.teacherId = user.teacherProfile?.id || '__NONE__';
      } else {
        where.teacherId = query.teacherId;
      }
    }
    if (query.courseId) where.courseId = query.courseId;
    if (query.status) where.status = query.status;

    if (query.startDate && query.endDate) {
      const start = new Date(query.startDate);
      const end = new Date(query.endDate);
      where.sessionDate = {
        gte: new Date(Date.UTC(start.getFullYear(), start.getMonth(), start.getDate())),
        lte: new Date(Date.UTC(end.getFullYear(), end.getMonth(), end.getDate(), 23, 59, 59)),
      };
    } else if (query.startDate) {
      const start = new Date(query.startDate);
      where.sessionDate = {
        gte: new Date(Date.UTC(start.getFullYear(), start.getMonth(), start.getDate())),
      };
    }

    return this.prisma.classSession.findMany({
      where,
      include: {
        class: true,
        course: true,
        teacher: { include: { user: { select: SAFE_USER_SELECT } } },
        _count: { select: { attendanceRecords: true } },
      },
      orderBy: [{ sessionDate: 'asc' }, { startTime: 'asc' }],
    });
  }

  async findSessionById(id: string, user: any) {
    const session = await this.prisma.classSession.findUnique({
      where: { id },
      include: {
        class: {
          include: {
            enrollments: {
              include: {
                student: { include: { user: { select: SAFE_USER_SELECT } } },
              },
            },
          },
        },
        course: true,
        teacher: { include: { user: { select: SAFE_USER_SELECT } } },
        attendanceRecords: {
          include: {
            student: { include: { user: { select: SAFE_USER_SELECT } } },
            markedBy: { select: SAFE_USER_SELECT },
          },
        },
      },
    });

    if (!session) {
      throw new NotFoundException('جلسه مورد نظر یافت نشد');
    }

    if (user.role !== Role.SUPER_ADMIN && session.schoolId !== user.schoolId) {
      throw new ForbiddenException('دسترسی به جلسه مدرسه دیگر مجاز نمی‌باشد');
    }

    return session;
  }

  async updateSession(id: string, dto: UpdateSessionDto, user: any) {
    const session = await this.findSessionById(id, user);

    // Permission check
    if (
      user.role === Role.TEACHER &&
      session.teacherId !== user.teacherProfile?.id
    ) {
      throw new ForbiddenException('دبیر تنها مجاز به ویرایش جلسات خود می‌باشد');
    }

    if (
      user.role !== Role.SUPER_ADMIN &&
      user.role !== Role.SCHOOL_ADMIN &&
      user.role !== Role.VICE_PRINCIPAL &&
      user.role !== Role.TEACHER
    ) {
      throw new ForbiddenException('شما مجوز ویرایش جلسه را ندارید');
    }

    const updated = await this.prisma.classSession.update({
      where: { id },
      data: {
        ...(dto.status ? { status: dto.status } : {}),
        ...(dto.topic !== undefined ? { topic: dto.topic?.trim() || null } : {}),
        ...(dto.notes !== undefined ? { notes: dto.notes?.trim() || null } : {}),
        ...(dto.room !== undefined ? { room: dto.room?.trim() || null } : {}),
        ...(dto.startTime ? { startTime: dto.startTime } : {}),
        ...(dto.endTime ? { endTime: dto.endTime } : {}),
      },
      include: {
        class: true,
        course: true,
        teacher: { include: { user: { select: SAFE_USER_SELECT } } },
      },
    });

    await this.auditLogService.log({
      actorUserId: user.id,
      action: AuditAction.UPDATE,
      resource: AuditResource.CLASS_SESSION,
      resourceId: id,
      schoolId: session.schoolId,
      metadata: { dto },
    });

    return updated;
  }

  async deleteSession(id: string, user: any) {
    const session = await this.findSessionById(id, user);

    if (
      user.role !== Role.SUPER_ADMIN &&
      user.role !== Role.SCHOOL_ADMIN &&
      user.role !== Role.VICE_PRINCIPAL
    ) {
      throw new ForbiddenException('تنها مدیران سامانه مجاز به حذف جلسه هستند');
    }

    await this.prisma.classSession.delete({
      where: { id },
    });

    await this.auditLogService.log({
      actorUserId: user.id,
      action: AuditAction.DELETE,
      resource: AuditResource.CLASS_SESSION,
      resourceId: id,
      schoolId: session.schoolId,
    });

    return { success: true, message: 'جلسه با موفقیت حذف شد' };
  }

  // -------------------------------------------------------------
  // UNIFIED CALENDAR AGGREGATION
  // -------------------------------------------------------------
  async getCalendarEvents(query: QueryCalendarDto, user: any) {
    const schoolId =
      user.role === Role.SUPER_ADMIN ? query.schoolId || user.schoolId : user.schoolId;

    const startDate = new Date(query.startDate);
    const endDate = new Date(query.endDate);
    const startIsoMidnight = new Date(
      Date.UTC(startDate.getFullYear(), startDate.getMonth(), startDate.getDate()),
    );
    const endIsoMidnight = new Date(
      Date.UTC(endDate.getFullYear(), endDate.getMonth(), endDate.getDate(), 23, 59, 59),
    );

    const typeFilter = query.type || 'ALL';
    const events: any[] = [];

    // 1. Fetch Class Sessions
    if (typeFilter === 'ALL' || typeFilter === 'CLASS_SESSION') {
      const sessionWhere: any = {
        sessionDate: { gte: startIsoMidnight, lte: endIsoMidnight },
      };

      if (schoolId) sessionWhere.schoolId = schoolId;

      if (user.role === Role.TEACHER) {
        sessionWhere.teacherId = user.teacherProfile?.id;
      } else if (user.role === Role.STUDENT) {
        const enrollments = await this.prisma.enrollment.findMany({
          where: { studentId: user.studentProfile?.id },
          select: { classId: true },
        });
        sessionWhere.classId = { in: enrollments.map((e) => e.classId) };
      } else if (user.role === Role.COUNSELOR) {
        const counselorStudents = await this.prisma.studentProfile.findMany({
          where: { counselorId: user.counselorProfile?.id },
          select: { enrollments: { select: { classId: true } } },
        });
        const classIds = new Set<string>();
        counselorStudents.forEach((cs) => {
          cs.enrollments.forEach((e) => classIds.add(e.classId));
        });
        sessionWhere.classId = { in: Array.from(classIds) };
      } else if (user.role === Role.PARENT) {
        const parentStudents = await this.prisma.parentStudent.findMany({
          where: { parentId: user.parentProfile?.id },
          select: {
            student: {
              select: {
                enrollments: { select: { classId: true } },
              },
            },
          },
        });
        const classIds = new Set<string>();
        parentStudents.forEach((ps) => {
          ps.student?.enrollments.forEach((e) => classIds.add(e.classId));
        });
        sessionWhere.classId = { in: Array.from(classIds) };
      }

      // Safe Filters
      if (query.classId) {
        if (user.role === Role.STUDENT || user.role === Role.PARENT || user.role === Role.COUNSELOR) {
          const allowedClassIds: string[] = sessionWhere.classId?.in || [];
          sessionWhere.classId = allowedClassIds.includes(query.classId) ? query.classId : '__NONE__';
        } else {
          sessionWhere.classId = query.classId;
        }
      }
      if (query.teacherId) {
        if (user.role === Role.TEACHER) {
          sessionWhere.teacherId = user.teacherProfile?.id || '__NONE__';
        } else {
          sessionWhere.teacherId = query.teacherId;
        }
      }
      if (query.courseId) sessionWhere.courseId = query.courseId;

      const sessions = await this.prisma.classSession.findMany({
        where: sessionWhere,
        include: {
          class: true,
          course: true,
          teacher: { include: { user: { select: SAFE_USER_SELECT } } },
        },
      });

      for (const s of sessions) {
        const dateStr = s.sessionDate.toISOString().split('T')[0];
        const startIso = `${dateStr}T${s.startTime}:00`;
        const endIso = `${dateStr}T${s.endTime}:00`;
        events.push({
          id: s.id,
          type: 'CLASS_SESSION',
          title: `${s.course.name} (${s.class.name})`,
          date: dateStr,
          start: startIso,
          end: endIso,
          startAt: startIso,
          endAt: endIso,
          startTime: s.startTime,
          endTime: s.endTime,
          status: s.status,
          room: s.room,
          courseName: s.course.name,
          className: s.class.name,
          classId: s.classId,
          courseId: s.courseId,
          teacherId: s.teacherId,
          teacherName: s.teacher?.user
            ? `${s.teacher.user.firstName} ${s.teacher.user.lastName}`
            : '',
          sourceId: s.id,
          metadata: {
            topic: s.topic,
            notes: s.notes,
            room: s.room,
            className: s.class.name,
            courseName: s.course.name,
            teacher: s.teacher?.user
              ? `${s.teacher.user.firstName} ${s.teacher.user.lastName}`
              : '',
            status: s.status,
          },
        });
      }
    }

    // 2. Fetch Exams
    if (typeFilter === 'ALL' || typeFilter === 'EXAM') {
      const examWhere: any = {
        startAt: { gte: startIsoMidnight, lte: endIsoMidnight },
      };

      if (schoolId) examWhere.schoolId = schoolId;

      if (user.role === Role.TEACHER) {
        examWhere.teacherId = user.teacherProfile?.id;
      } else if (user.role === Role.STUDENT) {
        const enrollments = await this.prisma.enrollment.findMany({
          where: { studentId: user.studentProfile?.id },
          select: { classId: true },
        });
        examWhere.classId = { in: enrollments.map((e) => e.classId) };
        examWhere.status = { in: [ExamStatus.SCHEDULED, ExamStatus.ACTIVE, ExamStatus.COMPLETED] };
      } else if (user.role === Role.COUNSELOR) {
        const counselorStudents = await this.prisma.studentProfile.findMany({
          where: { counselorId: user.counselorProfile?.id },
          select: { enrollments: { select: { classId: true } } },
        });
        const classIds = new Set<string>();
        counselorStudents.forEach((cs) => {
          cs.enrollments.forEach((e) => classIds.add(e.classId));
        });
        examWhere.classId = { in: Array.from(classIds) };
      } else if (user.role === Role.PARENT) {
        const parentStudents = await this.prisma.parentStudent.findMany({
          where: { parentId: user.parentProfile?.id },
          select: {
            student: {
              select: {
                enrollments: { select: { classId: true } },
              },
            },
          },
        });
        const classIds = new Set<string>();
        parentStudents.forEach((ps) => {
          ps.student?.enrollments.forEach((e) => classIds.add(e.classId));
        });
        examWhere.classId = { in: Array.from(classIds) };
        examWhere.status = { in: [ExamStatus.SCHEDULED, ExamStatus.ACTIVE, ExamStatus.COMPLETED] };
      }

      // Safe Filters
      if (query.classId) {
        if (user.role === Role.STUDENT || user.role === Role.PARENT || user.role === Role.COUNSELOR) {
          const allowedClassIds: string[] = examWhere.classId?.in || [];
          examWhere.classId = allowedClassIds.includes(query.classId) ? query.classId : '__NONE__';
        } else {
          examWhere.classId = query.classId;
        }
      }
      if (query.courseId) examWhere.courseId = query.courseId;

      const exams = await this.prisma.exam.findMany({
        where: examWhere,
        include: {
          course: true,
          class: true,
          teacher: { include: { user: { select: SAFE_USER_SELECT } } },
        },
      });

      for (const e of exams) {
        const dateStr = e.startAt.toISOString().split('T')[0];
        const sTime = e.startAt.toISOString().substring(11, 16);
        const eTime = e.endAt ? e.endAt.toISOString().substring(11, 16) : undefined;
        const startIso = e.startAt.toISOString();
        const endIso = e.endAt ? e.endAt.toISOString() : startIso;

        events.push({
          id: e.id,
          type: 'EXAM',
          title: `آزمون: ${e.title} (${e.course?.name || ''})`,
          date: dateStr,
          start: startIso,
          end: endIso,
          startAt: startIso,
          endAt: endIso,
          startTime: sTime,
          endTime: eTime,
          status: e.status,
          courseName: e.course?.name,
          className: e.class?.name,
          classId: e.classId,
          courseId: e.courseId,
          teacherName: e.teacher?.user
            ? `${e.teacher.user.firstName} ${e.teacher.user.lastName}`
            : '',
          sourceId: e.id,
          metadata: {
            durationMinutes: e.durationMinutes,
            totalScore: e.totalScore,
            examType: e.type,
            className: e.class?.name,
            courseName: e.course?.name,
            teacher: e.teacher?.user
              ? `${e.teacher.user.firstName} ${e.teacher.user.lastName}`
              : '',
            status: e.status,
          },
        });
      }
    }

    // 3. Fetch Tasks
    if (typeFilter === 'ALL' || typeFilter === 'TASK') {
      const taskWhere: any = {
        dueDate: { gte: startIsoMidnight, lte: endIsoMidnight },
      };

      if (schoolId) taskWhere.schoolId = schoolId;

      if (user.role === Role.STUDENT) {
        taskWhere.assigneeId = user.id;
      } else if (user.role === Role.TEACHER || user.role === Role.COUNSELOR) {
        taskWhere.OR = [{ assigneeId: user.id }, { creatorId: user.id }];
      } else if (user.role === Role.PARENT) {
        const parentStudents = await this.prisma.parentStudent.findMany({
          where: { parentId: user.parentProfile?.id },
          select: { student: { select: { userId: true } } },
        });
        const userIds = parentStudents.map((ps) => ps.student.userId);
        taskWhere.assigneeId = { in: userIds };
      }

      const tasks = await this.prisma.task.findMany({
        where: taskWhere,
        include: {
          assignee: { select: SAFE_USER_SELECT },
        },
      });

      for (const t of tasks) {
        if (!t.dueDate) continue;
        const dateStr = t.dueDate.toISOString().split('T')[0];
        const dueIso = t.dueDate.toISOString();
        events.push({
          id: t.id,
          type: 'TASK',
          title: `تکلیف/تسک: ${t.title}`,
          date: dateStr,
          start: dueIso,
          end: dueIso,
          startAt: dueIso,
          endAt: dueIso,
          status: t.status,
          sourceId: t.id,
          metadata: {
            priority: t.priority,
            assignedTo: t.assignee
              ? `${t.assignee.firstName} ${t.assignee.lastName}`
              : '',
            status: t.status,
          },
        });
      }
    }

    // Sort events by date and startTime
    events.sort((a, b) => (a.start > b.start ? 1 : -1));

    return events;
  }
}

import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { AuditLogService } from '../audit-logs/audit-logs.service';
import {
  Role,
  AttendanceStatus,
  ClassSessionStatus,
  AuditAction,
  AuditResource,
} from '@prisma/client';
import { SAFE_USER_SELECT } from '../../common/utils/user-select.util';
import { BulkAttendanceDto } from './dto/bulk-attendance.dto';
import { QueryAttendanceDto } from './dto/query-attendance.dto';

@Injectable()
export class AttendanceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogService: AuditLogService,
  ) {}

  // -------------------------------------------------------------
  // SESSION ATTENDANCE ROSTER
  // -------------------------------------------------------------
  async getSessionAttendance(sessionId: string, user: any) {
    const session = await this.prisma.classSession.findUnique({
      where: { id: sessionId },
      include: {
        class: {
          include: {
            enrollments: {
              include: {
                student: {
                  include: {
                    user: { select: SAFE_USER_SELECT },
                  },
                },
              },
            },
          },
        },
        course: true,
        teacher: { include: { user: { select: SAFE_USER_SELECT } } },
        attendanceRecords: {
          include: {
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

    // Role-specific authorization
    if (
      user.role === Role.TEACHER &&
      session.teacherId !== user.teacherProfile?.id
    ) {
      // Check if teacher is assigned to this class/course via ClassTeacher
      const assignment = await this.prisma.classTeacher.findFirst({
        where: {
          classId: session.classId,
          courseId: session.courseId,
          teacherId: user.teacherProfile?.id,
        },
      });
      if (!assignment) {
        throw new ForbiddenException('دبیر تنها مجاز به مشاهده حضور و غیاب جلسات خود می‌باشد');
      }
    }

    // Build map of existing attendance records for quick lookup
    const recordMap = new Map<string, any>();
    session.attendanceRecords.forEach((rec) => {
      recordMap.set(rec.studentId, rec);
    });

    // Merge enrolled students with their attendance record
    const roster = session.class.enrollments.map((en) => {
      const student = en.student;
      const rec = recordMap.get(student.id);

      return {
        studentId: student.id,
        studentProfileId: student.id,
        userId: student.userId,
        studentNumber: student.studentNumber,
        firstName: student.user.firstName,
        lastName: student.user.lastName,
        nationalCode: student.user.nationalCode,
        status: rec ? rec.status : AttendanceStatus.PRESENT,
        isMarked: !!rec,
        note: rec ? rec.note : null,
        markedAt: rec ? rec.markedAt : null,
        markedBy: rec?.markedBy
          ? `${rec.markedBy.firstName} ${rec.markedBy.lastName}`
          : null,
      };
    });

    // Summary metrics
    const totalEnrolled = roster.length;
    const presentCount = roster.filter((r) => r.status === AttendanceStatus.PRESENT).length;
    const absentCount = roster.filter((r) => r.status === AttendanceStatus.ABSENT).length;
    const lateCount = roster.filter((r) => r.status === AttendanceStatus.LATE).length;
    const excusedCount = roster.filter((r) => r.status === AttendanceStatus.EXCUSED).length;
    const attendanceRate =
      totalEnrolled > 0 ? +((presentCount / totalEnrolled) * 100).toFixed(1) : null;

    return {
      session: {
        id: session.id,
        sessionDate: session.sessionDate,
        startTime: session.startTime,
        endTime: session.endTime,
        status: session.status,
        topic: session.topic,
        room: session.room,
        className: session.class.name,
        classId: session.class.id,
        courseName: session.course.name,
        courseId: session.course.id,
        teacherName: session.teacher?.user
          ? `${session.teacher.user.firstName} ${session.teacher.user.lastName}`
          : '',
      },
      summary: {
        totalEnrolled,
        presentCount,
        absentCount,
        lateCount,
        excusedCount,
        attendanceRate,
        attendanceRateLabel: attendanceRate !== null ? `${attendanceRate}%` : 'N/A',
      },
      students: roster,
    };
  }

  // -------------------------------------------------------------
  // BULK ATTENDANCE RECORDING
  // -------------------------------------------------------------
  async recordBulkAttendance(sessionId: string, dto: BulkAttendanceDto, user: any) {
    if (
      user.role === Role.STUDENT ||
      user.role === Role.PARENT ||
      user.role === Role.COUNSELOR
    ) {
      throw new ForbiddenException('تنها دبیر و کادر مدیریت مجاز به ثبت حضور و غیاب هستند');
    }

    const session = await this.prisma.classSession.findUnique({
      where: { id: sessionId },
      include: {
        class: {
          include: {
            enrollments: { select: { studentId: true } },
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

    if (user.role === Role.TEACHER && session.teacherId !== user.teacherProfile?.id) {
      const assignment = await this.prisma.classTeacher.findFirst({
        where: {
          classId: session.classId,
          courseId: session.courseId,
          teacherId: user.teacherProfile?.id,
        },
      });
      if (!assignment) {
        throw new ForbiddenException('دبیر تنها مجاز به ثبت حضور و غیاب برای جلسات خود می‌باشد');
      }
    }

    // Validate enrolled students to prevent cross-class IDOR
    const enrolledStudentIds = new Set(session.class.enrollments.map((e) => e.studentId));
    const validRecords = dto.records.filter((r) => enrolledStudentIds.has(r.studentId));

    if (validRecords.length === 0 && dto.records.length > 0) {
      throw new BadRequestException('هیچ یک از دانش‌آموزان ارسالی در این کلاس ثبت‌نام نشده‌اند');
    }

    const now = new Date();

    // Transactional bulk upsert
    await this.prisma.$transaction(async (tx) => {
      for (const rec of validRecords) {
        await tx.attendanceRecord.upsert({
          where: {
            sessionId_studentId: {
              sessionId,
              studentId: rec.studentId,
            },
          },
          create: {
            schoolId: session.schoolId,
            sessionId,
            studentId: rec.studentId,
            status: rec.status,
            note: rec.note?.trim() || null,
            markedById: user.id,
            markedAt: now,
          },
          update: {
            status: rec.status,
            note: rec.note?.trim() || null,
            markedById: user.id,
            markedAt: now,
          },
        });
      }

      // Mark session as completed if requested or default
      if (dto.markSessionCompleted !== false && session.status === ClassSessionStatus.SCHEDULED) {
        await tx.classSession.update({
          where: { id: sessionId },
          data: { status: ClassSessionStatus.COMPLETED },
        });
      }
    });

    await this.auditLogService.log({
      actorUserId: user.id,
      action: AuditAction.UPDATE,
      resource: AuditResource.ATTENDANCE,
      resourceId: sessionId,
      schoolId: session.schoolId,
      metadata: {
        sessionId,
        classId: session.classId,
        recordsCount: validRecords.length,
      },
    });

    return {
      success: true,
      message: `حضور و غیاب ${validRecords.length} دانش‌آموز با موفقیت ثبت شد`,
      count: validRecords.length,
    };
  }

  // -------------------------------------------------------------
  // STUDENT ATTENDANCE HISTORY & STATS
  // -------------------------------------------------------------
  async getStudentAttendance(studentIdentifier: string, user: any, query?: QueryAttendanceDto) {
    // Resolve student profile (support studentProfile.id or user.id)
    const student = await this.prisma.studentProfile.findFirst({
      where: {
        OR: [{ id: studentIdentifier }, { userId: studentIdentifier }],
      },
      include: {
        user: { select: SAFE_USER_SELECT },
        enrollments: { include: { class: true } },
      },
    });

    if (!student) {
      throw new NotFoundException('پروفایل دانش‌آموز یافت نشد');
    }

    // Role-based scoping & IDOR checks
    if (user.role === Role.STUDENT) {
      if (user.studentProfile?.id !== student.id && user.id !== student.userId) {
        throw new ForbiddenException('دانش‌آموز تنها مجاز به مشاهده حضور و غیاب خود است');
      }
    } else if (user.role === Role.PARENT) {
      const parentStudent = await this.prisma.parentStudent.findFirst({
        where: {
          parentId: user.parentProfile?.id,
          studentId: student.id,
        },
      });
      if (!parentStudent) {
        throw new ForbiddenException('دسترسی به حضور و غیاب این دانش‌آموز برای شما مجاز نیست');
      }
    } else if (user.role !== Role.SUPER_ADMIN) {
      if (student.schoolId && student.schoolId !== user.schoolId) {
        throw new ForbiddenException('دسترسی به اطلاعات دانش‌آموز مدرسه دیگر مجاز نیست');
      }
    }

    const where: any = { studentId: student.id };

    if (query?.status) where.status = query.status;

    if (query?.startDate && query?.endDate) {
      where.session = {
        sessionDate: {
          gte: new Date(query.startDate),
          lte: new Date(query.endDate),
        },
      };
    }

    const records = await this.prisma.attendanceRecord.findMany({
      where,
      include: {
        session: {
          include: {
            class: true,
            course: true,
            teacher: { include: { user: { select: SAFE_USER_SELECT } } },
          },
        },
        markedBy: { select: SAFE_USER_SELECT },
      },
      orderBy: { session: { sessionDate: 'desc' } },
    });

    // Zero-division safe math calculations
    const totalRecords = records.length;
    const presentCount = records.filter((r) => r.status === AttendanceStatus.PRESENT).length;
    const absentCount = records.filter((r) => r.status === AttendanceStatus.ABSENT).length;
    const lateCount = records.filter((r) => r.status === AttendanceStatus.LATE).length;
    const excusedCount = records.filter((r) => r.status === AttendanceStatus.EXCUSED).length;

    const attendanceRate =
      totalRecords > 0 ? +((presentCount / totalRecords) * 100).toFixed(1) : null;

    // Rule-based educational review indicator (framed neutrally)
    const needsReview =
      totalRecords > 0 &&
      ((attendanceRate !== null && attendanceRate < 75) || absentCount >= 3);

    return {
      student: {
        id: student.id,
        userId: student.userId,
        studentNumber: student.studentNumber,
        firstName: student.user.firstName,
        lastName: student.user.lastName,
        gradeLevel: student.gradeLevel,
        major: student.major,
      },
      summary: {
        totalRecords,
        presentCount,
        absentCount,
        lateCount,
        excusedCount,
        attendanceRate,
        attendanceRateLabel: attendanceRate !== null ? `${attendanceRate}%` : 'N/A',
        needsReview,
        reviewReason: needsReview
          ? absentCount >= 3
            ? `بیش از ۳ جلسه غیبت ثبت شده است (${absentCount} جلسه)`
            : `نرخ حضور کمتر از ۷۵ درصد است (${attendanceRate}%)`
          : null,
      },
      records: records.map((r) => ({
        id: r.id,
        sessionId: r.sessionId,
        status: r.status,
        note: r.note,
        markedAt: r.markedAt,
        sessionDate: r.session.sessionDate,
        startTime: r.session.startTime,
        endTime: r.session.endTime,
        className: r.session.class.name,
        courseName: r.session.course.name,
        teacherName: r.session.teacher?.user
          ? `${r.session.teacher.user.firstName} ${r.session.teacher.user.lastName}`
          : '',
        markedByName: r.markedBy
          ? `${r.markedBy.firstName} ${r.markedBy.lastName}`
          : 'سیستم',
      })),
    };
  }

  // -------------------------------------------------------------
  // ATTENDANCE STATS & AGGREGATES
  // -------------------------------------------------------------
  async getAttendanceStats(query: QueryAttendanceDto, user: any) {
    const schoolId =
      user.role === Role.SUPER_ADMIN ? query.schoolId || user.schoolId : user.schoolId;

    const where: any = {};
    if (schoolId) where.schoolId = schoolId;
    if (query.classId) where.session = { classId: query.classId };
    if (query.courseId) {
      where.session = { ...(where.session || {}), courseId: query.courseId };
    }
    if (query.teacherId) {
      where.session = { ...(where.session || {}), teacherId: query.teacherId };
    }
    if (user.role === Role.TEACHER) {
      where.session = {
        ...(where.session || {}),
        teacherId: user.teacherProfile?.id,
      };
    }

    const [statusCounts, totalSessions] = await Promise.all([
      this.prisma.attendanceRecord.groupBy({
        by: ['status'],
        where,
        _count: { id: true },
      }),
      this.prisma.classSession.count({
        where: {
          schoolId: schoolId || undefined,
          ...(query.classId ? { classId: query.classId } : {}),
          ...(user.role === Role.TEACHER ? { teacherId: user.teacherProfile?.id } : {}),
        },
      }),
    ]);

    const countMap: Record<string, number> = {
      PRESENT: 0,
      ABSENT: 0,
      LATE: 0,
      EXCUSED: 0,
    };

    statusCounts.forEach((c) => {
      countMap[c.status] = c._count.id;
    });

    const totalRecords =
      countMap.PRESENT + countMap.ABSENT + countMap.LATE + countMap.EXCUSED;

    const attendanceRate =
      totalRecords > 0 ? +((countMap.PRESENT / totalRecords) * 100).toFixed(1) : null;

    return {
      totalSessions,
      totalRecords,
      presentCount: countMap.PRESENT,
      absentCount: countMap.ABSENT,
      lateCount: countMap.LATE,
      excusedCount: countMap.EXCUSED,
      attendanceRate,
      attendanceRateLabel: attendanceRate !== null ? `${attendanceRate}%` : 'N/A',
    };
  }
}

import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { AuditLogService } from '../audit-logs/audit-logs.service';
import { AnalyticsService } from '../analytics/analytics.service';
import { Role, ParentRelationship, AuditAction, AuditResource } from '@prisma/client';
import { CreateParentDto } from './dto/create-parent.dto';
import { LinkParentDto } from './dto/link-parent.dto';
import { QueryParentsDto } from './dto/query-parents.dto';
import { QueryChildRecordsDto } from './dto/query-child-records.dto';
import { SAFE_USER_SELECT } from '../../common/utils/user-select.util';
import { parsePagination, paginateResponse } from '../../common/utils/pagination.util';
import * as bcrypt from 'bcryptjs';

@Injectable()
export class ParentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogService: AuditLogService,
    private readonly analyticsService: AnalyticsService,
  ) {}

  // ===========================================================================
  // SECTION 1: PARENT AUTHORIZATION & IDOR GUARD
  // ===========================================================================

  /**
   * Strictly validates that the authenticated parent is linked to the requested student.
   * If studentIdentifier is either StudentProfile.id or User.id, it resolves correctly.
   * If NO link exists, throws 403 Forbidden.
   */
  async validateParentChildLink(parentUserId: string, studentIdentifier: string) {
    const parentProfile = await this.prisma.parentProfile.findUnique({
      where: { userId: parentUserId },
      include: {
        school: { select: { id: true, name: true, code: true } },
      },
    });

    if (!parentProfile) {
      throw new ForbiddenException('پروفایل والد یافت نشد');
    }

    const student = await this.prisma.studentProfile.findFirst({
      where: {
        OR: [{ id: studentIdentifier }, { userId: studentIdentifier }],
      },
      include: {
        user: { select: SAFE_USER_SELECT },
        counselor: { include: { user: { select: SAFE_USER_SELECT } } },
      },
    });

    if (!student) {
      throw new NotFoundException('دانش‌آموز مورد نظر یافت نشد');
    }

    const link = await this.prisma.parentStudent.findUnique({
      where: {
        parentId_studentId: {
          parentId: parentProfile.id,
          studentId: student.id,
        },
      },
    });

    if (!link) {
      throw new ForbiddenException('شما اجازه دسترسی به اطلاعات این دانش‌آموز را ندارید');
    }

    return { parentProfile, student, link };
  }

  // ===========================================================================
  // SECTION 2: PARENT PORTAL APIS (PARENT ROLE ONLY)
  // ===========================================================================

  /**
   * GET /api/parents/me
   */
  async getMe(parentUserId: string) {
    const parentProfile = await this.prisma.parentProfile.findUnique({
      where: { userId: parentUserId },
      include: {
        user: { select: SAFE_USER_SELECT },
        school: { select: { id: true, name: true, code: true } },
        children: {
          include: {
            student: {
              include: {
                user: { select: SAFE_USER_SELECT },
                enrollments: {
                  include: {
                    class: { select: { id: true, name: true, gradeLevel: true } },
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!parentProfile) {
      throw new NotFoundException('پروفایل والد یافت نشد');
    }

    return {
      id: parentProfile.id,
      userId: parentProfile.userId,
      phone: parentProfile.phone,
      school: parentProfile.school,
      user: parentProfile.user,
      childrenCount: parentProfile.children.length,
      children: parentProfile.children.map((c) => ({
        studentId: c.student.id,
        userId: c.student.userId,
        firstName: c.student.user.firstName,
        lastName: c.student.user.lastName,
        fullName: `${c.student.user.firstName} ${c.student.user.lastName}`,
        gradeLevel: c.student.gradeLevel,
        major: c.student.major,
        studentNumber: c.student.studentNumber,
        class: c.student.enrollments[0]?.class || null,
        relationship: c.relationship,
        isPrimary: c.isPrimary,
      })),
    };
  }

  /**
   * GET /api/parents/me/children
   */
  async getChildren(parentUserId: string) {
    const parentProfile = await this.prisma.parentProfile.findUnique({
      where: { userId: parentUserId },
      include: {
        school: { select: { id: true, name: true, code: true } },
        children: {
          include: {
            student: {
              include: {
                user: { select: SAFE_USER_SELECT },
                enrollments: {
                  include: {
                    class: { select: { id: true, name: true, gradeLevel: true } },
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!parentProfile) {
      throw new NotFoundException('پروفایل والد یافت نشد');
    }

    return parentProfile.children.map((c) => ({
      studentId: c.student.id,
      userId: c.student.userId,
      firstName: c.student.user.firstName,
      lastName: c.student.user.lastName,
      fullName: `${c.student.user.firstName} ${c.student.user.lastName}`,
      gradeLevel: c.student.gradeLevel,
      major: c.student.major,
      studentNumber: c.student.studentNumber,
      className: c.student.enrollments[0]?.class?.name || 'کلاس نامشخص',
      classId: c.student.enrollments[0]?.class?.id || null,
      schoolName: parentProfile.school?.name || null,
      relationship: c.relationship,
      isPrimary: c.isPrimary,
    }));
  }

  /**
   * GET /api/parents/me/children/:studentId/overview
   */
  async getChildOverview(parentUserId: string, studentIdentifier: string) {
    const { student } = await this.validateParentChildLink(parentUserId, studentIdentifier);

    // 1. Fetch active class & courses
    const enrollment = await this.prisma.enrollment.findFirst({
      where: { studentId: student.id },
      include: {
        class: {
          include: {
            teacher: { include: { user: { select: SAFE_USER_SELECT } } },
            classTeachers: {
              include: {
                course: true,
                teacher: { include: { user: { select: SAFE_USER_SELECT } } },
              },
            },
          },
        },
      },
    });

    // 2. Active study plan summary
    const activePlan = await this.prisma.studyPlan.findFirst({
      where: { studentId: student.id, status: 'ACTIVE' },
      include: {
        items: true,
      },
    });

    const totalPlanItems = activePlan?.items.length || 0;
    const completedPlanItems = activePlan?.items.filter((i) => i.isCompleted).length || 0;
    const planCompletionRate = totalPlanItems > 0 ? Math.round((completedPlanItems / totalPlanItems) * 100) : 0;

    // 3. Pending assignments count
    const classId = enrollment?.classId;
    let totalAssignments = 0;
    let submittedAssignments = 0;

    if (classId) {
      totalAssignments = await this.prisma.assignment.count({
        where: { classId },
      });
      submittedAssignments = await this.prisma.assignmentSubmission.count({
        where: {
          studentId: student.id,
          assignment: { classId },
        },
      });
    }
    const pendingAssignments = Math.max(0, totalAssignments - submittedAssignments);

    // 4. Upcoming exams count
    const now = new Date();
    let upcomingExamsCount = 0;
    if (classId) {
      upcomingExamsCount = await this.prisma.exam.count({
        where: {
          classId,
          status: { in: ['SCHEDULED', 'ACTIVE'] },
          startAt: { gte: now },
        },
      });
    }

    // 5. Work reports count in last 30 days
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const workReportsCount = await this.prisma.workReport.count({
      where: {
        studentId: student.id,
        createdAt: { gte: thirtyDaysAgo },
      },
    });

    // 6. Basic analytics snapshot (Phase 9.3)
    let analyticsSnapshot: any = null;
    try {
      analyticsSnapshot = await this.analyticsService.getStudentAnalytics(student.id, {
        id: parentUserId,
        role: Role.PARENT,
      });
    } catch {
      analyticsSnapshot = null;
    }

    return {
      student: {
        id: student.id,
        userId: student.userId,
        firstName: student.user.firstName,
        lastName: student.user.lastName,
        fullName: `${student.user.firstName} ${student.user.lastName}`,
        gradeLevel: student.gradeLevel,
        major: student.major,
        studentNumber: student.studentNumber,
        counselor: student.counselor ? {
          name: student.counselor.user ? `${student.counselor.user.firstName || ''} ${student.counselor.user.lastName || ''}`.trim() : '—',
          phone: student.counselor.user?.phone || null,
        } : null,
      },
      class: enrollment?.class ? {
        id: enrollment.class.id,
        name: enrollment.class.name,
        gradeLevel: enrollment.class.gradeLevel,
        mainTeacher: enrollment.class.teacher?.user ? `${enrollment.class.teacher.user.firstName || ''} ${enrollment.class.teacher.user.lastName || ''}`.trim() : null,
        coursesCount: enrollment.class.classTeachers?.length || 0,
      } : null,
      kpis: {
        pendingAssignments,
        upcomingExams: upcomingExamsCount,
        studyPlanCompletion: planCompletionRate,
        workReportsLast30Days: workReportsCount,
      },
      studyPlanSummary: activePlan ? {
        id: activePlan.id,
        title: activePlan.title,
        startDate: activePlan.startDate,
        endDate: activePlan.endDate,
        totalItems: totalPlanItems,
        completedItems: completedPlanItems,
        completionRate: planCompletionRate,
      } : null,
      analyticsSnapshot: analyticsSnapshot ? {
        overall: analyticsSnapshot.overall,
        trend: analyticsSnapshot.trend,
        attention: analyticsSnapshot.attention,
        performanceSummary: analyticsSnapshot.performanceSummary,
      } : null,
    };
  }

  /**
   * GET /api/parents/me/children/:studentId/study-plan
   */
  async getChildStudyPlan(parentUserId: string, studentIdentifier: string) {
    const { student } = await this.validateParentChildLink(parentUserId, studentIdentifier);

    const activePlan = await this.prisma.studyPlan.findFirst({
      where: { studentId: student.id, status: 'ACTIVE' },
      include: {
        counselor: { include: { user: { select: SAFE_USER_SELECT } } },
        items: {
          include: {
            course: { select: { id: true, name: true, code: true } },
          },
          orderBy: [{ scheduledDate: 'asc' }, { scheduledTime: 'asc' }],
        },
      },
    });

    if (!activePlan) {
      return {
        hasPlan: false,
        message: 'هیچ برنامه مطالعاتی فعالی برای این دانش‌آموز ثبت نشده است',
        plan: null,
      };
    }

    const totalItems = activePlan.items.length;
    const completedItems = activePlan.items.filter((i) => i.isCompleted).length;
    const completionRate = totalItems > 0 ? Math.round((completedItems / totalItems) * 100) : 0;

    // Format today's items
    const today = new Date().toISOString().split('T')[0];
    const todayItems = activePlan.items.filter((i) => {
      if (!i.scheduledDate) return false;
      const itemDate = new Date(i.scheduledDate).toISOString().split('T')[0];
      return itemDate === today;
    });

    return {
      hasPlan: true,
      plan: {
        id: activePlan.id,
        title: activePlan.title,
        status: activePlan.status,
        startDate: activePlan.startDate,
        endDate: activePlan.endDate,
        notes: activePlan.notes,
        counselorName: activePlan.counselor ? `${activePlan.counselor.user.firstName} ${activePlan.counselor.user.lastName}` : null,
        totalItems,
        completedItems,
        completionRate,
        todayItemsCount: todayItems.length,
        items: activePlan.items.map((item) => ({
          id: item.id,
          title: item.title,
          subject: item.subject,
          activityType: item.activityType,
          courseName: item.course?.name || item.subject || 'عمومی',
          scheduledDate: item.scheduledDate,
          scheduledTime: item.scheduledTime,
          durationMinutes: item.durationMinutes,
          status: item.status,
          isCompleted: item.isCompleted,
          notes: item.notes,
        })),
      },
    };
  }

  /**
   * GET /api/parents/me/children/:studentId/work-reports
   */
  async getChildWorkReports(parentUserId: string, studentIdentifier: string, query: QueryChildRecordsDto) {
    const { student } = await this.validateParentChildLink(parentUserId, studentIdentifier);
    const { isPaginated, skip, limit, page } = parsePagination(query);

    const where: any = {
      studentId: student.id,
    };

    if (query.status) {
      where.status = query.status;
    }

    if (query.startDate || query.endDate) {
      where.reportDate = {};
      if (query.startDate) where.reportDate.gte = new Date(query.startDate);
      if (query.endDate) where.reportDate.lte = new Date(query.endDate);
    }

    const [total, reports] = await Promise.all([
      this.prisma.workReport.count({ where }),
      this.prisma.workReport.findMany({
        where,
        skip,
        take: isPaginated ? limit : undefined,
        orderBy: { reportDate: 'desc' },
        include: {
          studyPlanItem: {
            include: {
              course: { select: { id: true, name: true } },
            },
          },
        },
      }),
    ]);

    const formatted = reports.map((r) => ({
      id: r.id,
      reportDate: r.reportDate,
      durationMinutes: r.durationMinutes,
      studyHours: Math.round((r.durationMinutes / 60) * 10) / 10,
      activity: r.activity,
      courseName: r.studyPlanItem?.course?.name || 'عمومی',
      status: r.status,
      description: r.description,
      notes: r.notes,
      createdAt: r.createdAt,
    }));

    return paginateResponse(formatted, total, page, limit, isPaginated);
  }

  /**
   * GET /api/parents/me/children/:studentId/assignments
   */
  async getChildAssignments(parentUserId: string, studentIdentifier: string, query: QueryChildRecordsDto) {
    const { student } = await this.validateParentChildLink(parentUserId, studentIdentifier);
    const { isPaginated, skip, limit, page } = parsePagination(query);

    const enrollments = await this.prisma.enrollment.findMany({
      where: { studentId: student.id },
      select: { classId: true },
    });

    const classIds = enrollments.map((e) => e.classId);

    if (classIds.length === 0) {
      return paginateResponse([], 0, page, limit, isPaginated);
    }

    const where: any = {
      classId: { in: classIds },
    };

    const [total, assignments] = await Promise.all([
      this.prisma.assignment.count({ where }),
      this.prisma.assignment.findMany({
        where,
        skip,
        take: isPaginated ? limit : undefined,
        orderBy: { dueDate: 'desc' },
        include: {
          course: { select: { id: true, name: true } },
          class: { select: { id: true, name: true } },
          teacher: { include: { user: { select: SAFE_USER_SELECT } } },
          submissions: {
            where: { studentId: student.id },
            select: {
              id: true,
              status: true,
              score: true,
              feedback: true,
              submittedAt: true,
            },
          },
        },
      }),
    ]);

    const formatted = assignments.map((a) => {
      const sub = a.submissions[0] || null;
      return {
        id: a.id,
        title: a.title,
        description: a.description,
        courseName: a.course?.name || 'عمومی',
        className: a.class?.name || '',
        teacherName: a.teacher ? `${a.teacher.user.firstName} ${a.teacher.user.lastName}` : null,
        dueDate: a.dueDate,
        isSubmitted: !!sub,
        submissionStatus: sub?.status || 'PENDING',
        score: sub?.score ?? null,
        feedback: sub?.feedback || null,
        submittedAt: sub?.submittedAt || null,
      };
    });

    return paginateResponse(formatted, total, page, limit, isPaginated);
  }

  /**
   * GET /api/parents/me/children/:studentId/exams
   */
  async getChildExams(parentUserId: string, studentIdentifier: string) {
    const { student } = await this.validateParentChildLink(parentUserId, studentIdentifier);

    const enrollments = await this.prisma.enrollment.findMany({
      where: { studentId: student.id },
      select: { classId: true },
    });

    const classIds = enrollments.map((e) => e.classId);

    const exams = await this.prisma.exam.findMany({
      where: {
        OR: [
          { classId: { in: classIds } },
          { assignments: { some: { studentId: student.id } } },
        ],
      },
      include: {
        course: { select: { id: true, name: true } },
        teacher: { include: { user: { select: SAFE_USER_SELECT } } },
        attempts: {
          where: { studentId: student.id },
          select: {
            id: true,
            status: true,
            score: true,
            percentage: true,
            startedAt: true,
            submittedAt: true,
          },
        },
        results: {
          where: { studentId: student.id },
          select: {
            id: true,
            totalScore: true,
            maxScore: true,
            percentage: true,
            isPassed: true,
            status: true,
            publishedAt: true,
          },
        },
      },
      orderBy: { startAt: 'desc' },
    });

    return exams.map((ex) => {
      const attempt = ex.attempts[0] || null;
      const result = ex.results[0] || null;

      return {
        id: ex.id,
        title: ex.title,
        description: ex.description,
        courseName: ex.course?.name || 'عمومی',
        teacherName: ex.teacher ? `${ex.teacher.user.firstName} ${ex.teacher.user.lastName}` : null,
        examType: ex.type,
        status: ex.status,
        startAt: ex.startAt,
        endAt: ex.endAt,
        durationMinutes: ex.durationMinutes,
        totalScore: ex.totalScore,
        passingScore: ex.passingScore,
        attemptStatus: attempt?.status || 'NOT_STARTED',
        hasResult: !!result,
        score: result ? result.totalScore : attempt?.score ?? null,
        percentage: result ? result.percentage : attempt?.percentage ?? null,
        isPassed: result?.isPassed ?? null,
      };
    });
  }

  /**
   * GET /api/parents/me/children/:studentId/results
   */
  async getChildResults(parentUserId: string, studentIdentifier: string) {
    const { student } = await this.validateParentChildLink(parentUserId, studentIdentifier);

    const results = await this.prisma.examResult.findMany({
      where: {
        studentId: student.id,
      },
      include: {
        exam: {
          include: {
            course: { select: { id: true, name: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return results.map((res) => ({
      id: res.id,
      examId: res.examId,
      examTitle: res.exam.title,
      courseName: res.exam.course?.name || 'عمومی',
      score: res.totalScore,
      totalScore: res.maxScore,
      percentage: res.percentage,
      isPassed: res.isPassed,
      publishedAt: res.publishedAt,
    }));
  }

  /**
   * GET /api/parents/me/children/:studentId/analytics
   */
  async getChildAnalytics(parentUserId: string, studentIdentifier: string) {
    const { student } = await this.validateParentChildLink(parentUserId, studentIdentifier);

    const [generalAnalytics, courseBreakdown] = await Promise.all([
      this.analyticsService.getStudentAnalytics(student.id, {
        id: parentUserId,
        role: Role.PARENT,
      }),
      this.analyticsService.getStudentCourseAnalytics(student.id, {
        id: parentUserId,
        role: Role.PARENT,
      }).catch(() => []),
    ]);

    return {
      ...generalAnalytics,
      courseBreakdown: Array.isArray(courseBreakdown) ? courseBreakdown : [],
    };
  }

  // ===========================================================================
  // SECTION 3: PARENT MANAGEMENT (SCHOOL ADMIN & SUPER ADMIN)
  // ===========================================================================

  /**
   * Lists parents in the school (or system-wide for Super Admin) with linked children.
   */
  async listParents(currentUser: any, query: QueryParentsDto) {
    const { isPaginated, skip, limit, page } = parsePagination(query);

    const where: any = {};

    if (currentUser.role === Role.SCHOOL_ADMIN || currentUser.role === Role.VICE_PRINCIPAL) {
      if (!currentUser.schoolId) {
        throw new ForbiddenException('مدیر مدرسه به مدرسه‌ای منتسب نیست');
      }
      where.schoolId = currentUser.schoolId;
    }

    if (query.search) {
      where.user = {
        OR: [
          { firstName: { contains: query.search, mode: 'insensitive' } },
          { lastName: { contains: query.search, mode: 'insensitive' } },
          { username: { contains: query.search, mode: 'insensitive' } },
          { phone: { contains: query.search, mode: 'insensitive' } },
        ],
      };
    }

    if (query.studentId) {
      where.children = {
        some: {
          studentId: query.studentId,
        },
      };
    }

    const [total, parents] = await Promise.all([
      this.prisma.parentProfile.count({ where }),
      this.prisma.parentProfile.findMany({
        where,
        skip,
        take: isPaginated ? limit : undefined,
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: SAFE_USER_SELECT },
          school: { select: { id: true, name: true, code: true } },
          children: {
            include: {
              student: {
                include: {
                  user: { select: SAFE_USER_SELECT },
                  enrollments: {
                    include: {
                      class: { select: { id: true, name: true } },
                    },
                  },
                },
              },
            },
          },
        },
      }),
    ]);

    const formatted = parents.map((p) => ({
      id: p.id,
      userId: p.userId,
      phone: p.phone,
      createdAt: p.createdAt,
      school: p.school,
      user: p.user,
      linkedChildrenCount: p.children.length,
      children: p.children.map((c) => ({
        studentId: c.student.id,
        fullName: `${c.student.user.firstName} ${c.student.user.lastName}`,
        className: c.student.enrollments[0]?.class?.name || 'کلاس نامشخص',
        relationship: c.relationship,
        isPrimary: c.isPrimary,
      })),
    }));

    return paginateResponse(formatted, total, page, limit, isPaginated);
  }

  /**
   * Creates a new PARENT user & profile, with optional initial student linkage.
   */
  async createParent(dto: CreateParentDto, currentUser: any) {
    let schoolId = currentUser.schoolId;

    if (currentUser.role === Role.SUPER_ADMIN && !schoolId) {
      if (dto.studentId) {
        const targetStudent = await this.prisma.studentProfile.findUnique({
          where: { id: dto.studentId },
          select: { schoolId: true },
        });
        schoolId = targetStudent?.schoolId || null;
      }
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);

    const created = await this.prisma.$transaction(async (tx) => {
      // Check duplicate username, email, nationalCode
      const duplicate = await tx.user.findFirst({
        where: {
          OR: [
            { username: dto.username },
            dto.email ? { email: dto.email } : undefined,
            dto.nationalCode ? { nationalCode: dto.nationalCode } : undefined,
          ].filter(Boolean) as any,
        },
      });

      if (duplicate) {
        if (duplicate.username === dto.username) throw new ConflictException('نام کاربری تکراری است');
        if (dto.email && duplicate.email === dto.email) throw new ConflictException('ایمیل تکراری است');
        if (dto.nationalCode && duplicate.nationalCode === dto.nationalCode) throw new ConflictException('کد ملی تکراری است');
      }

      // Check school capacity if assigned to school
      if (schoolId) {
        await tx.$executeRaw`SELECT id FROM "School" WHERE id = ${schoolId} FOR UPDATE`;

        const school = await tx.school.findUnique({
          where: { id: schoolId },
          select: { id: true, isActive: true, maxUsers: true },
        });

        if (!school) throw new NotFoundException('مدرسه یافت نشد');
        if (!school.isActive) throw new BadRequestException('امکان افزودن کاربر به مدرسه غیرفعال وجود ندارد');

        const totalUsers = await tx.user.count({
          where: { schoolId, isActive: true },
        });

        if (totalUsers >= school.maxUsers) {
          throw new ForbiddenException({
            statusCode: 403,
            error: 'LIMIT_REACHED',
            message: `سقف مجاز کل کاربران مدرسه تکمیل شده است (حداکثر ${school.maxUsers} کاربر)`,
          });
        }
      }

      // Validate student if specified
      let studentToLink: any = null;
      if (dto.studentId) {
        studentToLink = await tx.studentProfile.findUnique({
          where: { id: dto.studentId },
          include: { user: true },
        });

        if (!studentToLink) {
          throw new NotFoundException('دانش‌آموز مورد نظر برای انتساب یافت نشد');
        }

        const studentSchoolId = studentToLink.schoolId || studentToLink.user.schoolId;
        if (schoolId && studentSchoolId && studentSchoolId !== schoolId) {
          throw new ForbiddenException('امکان انتساب والد به دانش‌آموز مدرسه دیگر وجود ندارد');
        }
      }

      // 1. Create User with Role.PARENT
      const user = await tx.user.create({
        data: {
          username: dto.username,
          passwordHash,
          firstName: dto.firstName,
          lastName: dto.lastName,
          email: dto.email,
          phone: dto.phone,
          nationalCode: dto.nationalCode,
          role: Role.PARENT,
          schoolId,
        },
      });

      // 2. Create ParentProfile
      const parentProfile = await tx.parentProfile.create({
        data: {
          userId: user.id,
          schoolId,
          phone: dto.phone,
        },
      });

      // 3. Link student if requested
      if (studentToLink) {
        await tx.parentStudent.create({
          data: {
            parentId: parentProfile.id,
            studentId: studentToLink.id,
            relationship: dto.relationship || ParentRelationship.OTHER,
            isPrimary: dto.isPrimary || false,
          },
        });
      }

      return { user, parentProfile };
    });

    // Audit Log (stripped of passwords and sensitive keys)
    await this.auditLogService.log({
      actorUserId: currentUser.id,
      schoolId,
      action: AuditAction.CREATE,
      resource: AuditResource.PARENT,
      resourceId: created.parentProfile.id,
      success: true,
      metadata: {
        username: created.user.username,
        linkedStudentId: dto.studentId || null,
      },
    });

    return await this.prisma.parentProfile.findUnique({
      where: { id: created.parentProfile.id },
      include: {
        user: { select: SAFE_USER_SELECT },
        children: {
          include: {
            student: {
              include: { user: { select: SAFE_USER_SELECT } },
            },
          },
        },
      },
    });
  }

  /**
   * Links an existing Parent to an existing Student.
   */
  async linkParentToStudent(parentId: string, dto: LinkParentDto, currentUser: any) {
    const parent = await this.prisma.parentProfile.findUnique({
      where: { id: parentId },
      include: { user: true },
    });

    if (!parent) {
      throw new NotFoundException('پروفایل والد یافت نشد');
    }

    const student = await this.prisma.studentProfile.findFirst({
      where: {
        OR: [{ id: dto.studentId }, { userId: dto.studentId }],
      },
      include: { user: true },
    });

    if (!student) {
      throw new NotFoundException('پروفایل دانش‌آموز یافت نشد');
    }

    // Cross-school security check
    const studentSchoolId = student.schoolId || student.user.schoolId;
    const parentSchoolId = parent.schoolId || parent.user.schoolId;

    if (currentUser.role === Role.SCHOOL_ADMIN || currentUser.role === Role.VICE_PRINCIPAL) {
      if (studentSchoolId !== currentUser.schoolId || (parentSchoolId && parentSchoolId !== currentUser.schoolId)) {
        throw new ForbiddenException('شما فقط مجاز به انتساب والد و دانش‌آموز در مدرسه خود هستید');
      }
    }

    // Check duplicate link
    const existing = await this.prisma.parentStudent.findUnique({
      where: {
        parentId_studentId: {
          parentId: parent.id,
          studentId: student.id,
        },
      },
    });

    if (existing) {
      throw new ConflictException('این والد قبلاً به این دانش‌آموز متصل شده است');
    }

    const link = await this.prisma.parentStudent.create({
      data: {
        parentId: parent.id,
        studentId: student.id,
        relationship: dto.relationship || ParentRelationship.OTHER,
        isPrimary: dto.isPrimary || false,
      },
    });

    await this.auditLogService.log({
      actorUserId: currentUser.id,
      schoolId: studentSchoolId,
      action: AuditAction.ASSIGN,
      resource: AuditResource.PARENT,
      resourceId: parent.id,
      success: true,
      metadata: {
        studentId: student.id,
        relationship: dto.relationship,
        isPrimary: dto.isPrimary,
      },
    });

    return {
      success: true,
      message: 'دانش‌آموز با موفقیت به حساب والد متصل گردید',
      link,
    };
  }

  /**
   * Unlinks a Parent from a Student.
   */
  async unlinkParentFromStudent(parentId: string, studentId: string, currentUser: any) {
    const link = await this.prisma.parentStudent.findFirst({
      where: {
        parentId,
        OR: [{ studentId }, { student: { userId: studentId } }],
      },
      include: {
        parent: { include: { user: true } },
        student: { include: { user: true } },
      },
    });

    if (!link) {
      throw new NotFoundException('ارتباط والد و دانش‌آموز یافت نشد');
    }

    const studentSchoolId = link.student.schoolId || link.student.user.schoolId;
    if (currentUser.role === Role.SCHOOL_ADMIN || currentUser.role === Role.VICE_PRINCIPAL) {
      if (studentSchoolId !== currentUser.schoolId) {
        throw new ForbiddenException('شما اجازه حذف انتساب در مدرسه دیگر را ندارید');
      }
    }

    await this.prisma.parentStudent.delete({
      where: { id: link.id },
    });

    await this.auditLogService.log({
      actorUserId: currentUser.id,
      schoolId: studentSchoolId,
      action: AuditAction.UNASSIGN,
      resource: AuditResource.PARENT,
      resourceId: parentId,
      success: true,
      metadata: {
        studentId: link.studentId,
      },
    });

    return {
      success: true,
      message: 'ارتباط والد و دانش‌آموز با موفقیت لغو شد',
    };
  }

  /**
   * Activates / Deactivates a Parent user account.
   */
  async updateParentStatus(parentId: string, isActive: boolean, currentUser: any) {
    const parent = await this.prisma.parentProfile.findUnique({
      where: { id: parentId },
      include: { user: true },
    });

    if (!parent) {
      throw new NotFoundException('پروفایل والد یافت نشد');
    }

    if (currentUser.role === Role.SCHOOL_ADMIN || currentUser.role === Role.VICE_PRINCIPAL) {
      if (parent.schoolId !== currentUser.schoolId) {
        throw new ForbiddenException('شما فقط مجاز به تغییر وضعیت اولیای مدرسه خود هستید');
      }
    }

    await this.prisma.user.update({
      where: { id: parent.userId },
      data: { isActive },
    });

    await this.auditLogService.log({
      actorUserId: currentUser.id,
      schoolId: parent.schoolId,
      action: isActive ? AuditAction.ACTIVATE : AuditAction.DEACTIVATE,
      resource: AuditResource.PARENT,
      resourceId: parentId,
      success: true,
      metadata: { isActive },
    });

    return {
      success: true,
      message: `حساب والد با موفقیت ${isActive ? 'فعال' : 'غیرفعال'} شد`,
    };
  }
}

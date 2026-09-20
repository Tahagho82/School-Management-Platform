import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { Role } from '@prisma/client';
import { SAFE_USER_SELECT } from '../../common/utils/user-select.util';
import { parsePagination, paginateResponse } from '../../common/utils/pagination.util';
import { GetStudentTimelineDto } from './dto/get-student-timeline.dto';

export interface TimelineEvent {
  id: string;
  type: 'EXAM' | 'ASSIGNMENT' | 'STUDY_PLAN' | 'WORK_REPORT' | 'TASK';
  title: string;
  description?: string;
  timestamp: string;
  badgeVariant: 'primary' | 'success' | 'warning' | 'info' | 'destructive' | 'neutral';
  metadata?: Record<string, any>;
}

@Injectable()
export class StudentsService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Resolves StudentProfile by either StudentProfile.id or User.id or 'me'
   */
  async findStudentProfileWithUser(studentIdentifier: string, currentUser?: any) {
    let identifier = studentIdentifier;
    if (identifier === 'me' && currentUser) {
      identifier = currentUser.studentProfile?.id || currentUser.id;
    }

    const student = await this.prisma.studentProfile.findFirst({
      where: {
        OR: [{ id: identifier }, { userId: identifier }],
      },
      include: {
        user: { select: SAFE_USER_SELECT },
        counselor: { include: { user: { select: SAFE_USER_SELECT } } },
      },
    });

    if (!student) {
      throw new NotFoundException('پروفایل دانش‌آموز یافت نشد');
    }

    return student;
  }

  /**
   * Enforces strict multi-tenant and relationship-based authorization:
   * - SUPER_ADMIN: global system scope
   * - SCHOOL_ADMIN / VICE_PRINCIPAL: own school only
   * - COUNSELOR: primary assigned student only
   * - TEACHER: enrolled student in class taught by teacher only
   * - STUDENT: self only
   */
  async validateStudentAccess(student: any, currentUser: any) {
    if (!currentUser) {
      throw new ForbiddenException('دسترسی غیرمجاز است');
    }

    if (currentUser.role === Role.SUPER_ADMIN) {
      return true;
    }

    if (currentUser.role === Role.STUDENT) {
      const isSelf =
        currentUser.id === student.userId ||
        currentUser.studentProfile?.id === student.id;
      if (!isSelf) {
        throw new ForbiddenException('شما اجازه مشاهده پرونده این دانش‌آموز را ندارید');
      }
      return true;
    }

    if (currentUser.role === Role.PARENT) {
      const parentProfile = await this.prisma.parentProfile.findUnique({
        where: { userId: currentUser.id },
      });
      if (!parentProfile) {
        throw new ForbiddenException('پروفایل والد یافت نشد');
      }
      const linked = await this.prisma.parentStudent.findUnique({
        where: {
          parentId_studentId: {
            parentId: parentProfile.id,
            studentId: student.id,
          },
        },
      });
      if (!linked) {
        throw new ForbiddenException('شما به این دانش‌آموز دسترسی ندارید');
      }
      return true;
    }

    const studentSchoolId = student.schoolId || student.user.schoolId;

    if (
      currentUser.role === Role.SCHOOL_ADMIN ||
      currentUser.role === Role.VICE_PRINCIPAL
    ) {
      if (studentSchoolId !== currentUser.schoolId) {
        throw new ForbiddenException('این دانش‌آموز متعلق به مدرسه شما نیست');
      }
      return true;
    }

    if (currentUser.role === Role.COUNSELOR) {
      const counselorProfileId = currentUser.counselorProfile?.id;
      if (!counselorProfileId || student.counselorId !== counselorProfileId) {
        throw new ForbiddenException('این دانش‌آموز به شما منتسب نشده است');
      }
      return true;
    }

    if (currentUser.role === Role.TEACHER) {
      const teacherProfileId = currentUser.teacherProfile?.id;
      if (!teacherProfileId) {
        throw new ForbiddenException('پروفایل دبیر یافت نشد');
      }

      const teachesStudent = await this.prisma.enrollment.findFirst({
        where: {
          studentId: student.id,
          class: {
            OR: [
              { teacherId: teacherProfileId },
              { classTeachers: { some: { teacherId: teacherProfileId } } },
            ],
          },
        },
      });

      if (!teachesStudent) {
        throw new ForbiddenException('شما مدرس کلاسی که این دانش‌آموز در آن ثبت‌نام دارد نیستید');
      }
      return true;
    }

    throw new ForbiddenException('شما اجازه دسترسی به پرونده این دانش‌آموز را ندارید');
  }

  /**
   * Comprehensive Student 360 Profile & Academic Core
   */
  async getStudent360Profile(studentIdentifier: string, currentUser: any) {
    const student = await this.findStudentProfileWithUser(studentIdentifier, currentUser);
    await this.validateStudentAccess(student, currentUser);

    const now = new Date();
    const studentSchoolId = student.schoolId || student.user?.schoolId;

    // 1. Fetch School & Academic Classes in parallel
    const [school, enrollments] = await Promise.all([
      studentSchoolId
        ? this.prisma.school.findUnique({
            where: { id: studentSchoolId },
            select: { id: true, name: true, code: true, address: true, phone: true },
          })
        : Promise.resolve(null),
      this.prisma.enrollment.findMany({
        where: { studentId: student.id },
        include: {
          class: {
            include: {
              teacher: { include: { user: { select: SAFE_USER_SELECT } } },
              classTeachers: {
                include: {
                  teacher: { include: { user: { select: SAFE_USER_SELECT } } },
                  course: true,
                },
              },
            },
          },
        },
        orderBy: { enrolledAt: 'desc' },
      }),
    ]);

    const enrolledClassIds = enrollments.map((e) => e.classId).filter(Boolean);
    const activeEnrollment =
      enrollments.find((e) => e.class?.status === 'ACTIVE') || enrollments[0] || null;

    // Extract unique courses & teachers for this student
    const coursesMap = new Map<string, any>();
    const teachersMap = new Map<string, any>();

    for (const en of enrollments) {
      const cls = en.class;
      if (!cls) continue;

      if (cls.teacher && cls.teacher.user) {
        teachersMap.set(cls.teacher.id, {
          id: cls.teacher.id,
          userId: cls.teacher.userId,
          name: `${cls.teacher.user.firstName || ''} ${cls.teacher.user.lastName || ''}`.trim(),
          specialization: cls.teacher.specialization || 'دبیر اصلی',
          className: cls.name,
          courseName: 'مدیریت کلاس',
        });
      }

      for (const ct of cls.classTeachers || []) {
        if (ct.course) {
          coursesMap.set(ct.course.id, {
            id: ct.course.id,
            name: ct.course.name,
            code: ct.course.code,
            className: cls.name,
            classId: cls.id,
            teacherName: ct.teacher?.user
              ? `${ct.teacher.user.firstName || ''} ${ct.teacher.user.lastName || ''}`.trim()
              : 'نامشخص',
          });
        }

        if (ct.teacher && ct.teacher.user) {
          teachersMap.set(ct.teacher.id, {
            id: ct.teacher.id,
            userId: ct.teacher.userId,
            name: `${ct.teacher.user.firstName || ''} ${ct.teacher.user.lastName || ''}`.trim(),
            specialization: ct.teacher.specialization || ct.course?.name || 'دبیر درس',
            className: cls.name,
            courseName: ct.course?.name || '—',
          });
        }
      }
    }

    // 2. Fetch Assignments, Exams, Study Plans, Work Reports, Tasks in parallel
    const [assignments, submissions, exams, attempts, studyPlans, workReports, tasks, attendanceRecords] =
      await Promise.all([
        enrolledClassIds.length > 0
          ? this.prisma.assignment.findMany({
              where: { classId: { in: enrolledClassIds } },
              include: {
                course: { select: { id: true, name: true, code: true } },
                teacher: { include: { user: { select: SAFE_USER_SELECT } } },
              },
              orderBy: { createdAt: 'desc' },
            })
          : Promise.resolve([]),
        this.prisma.assignmentSubmission.findMany({
          where: { studentId: student.id },
          include: {
            assignment: {
              select: {
                id: true,
                title: true,
                dueDate: true,
                course: { select: { name: true } },
              },
            },
          },
          orderBy: { submittedAt: 'desc' },
        }),
        this.prisma.exam.findMany({
          where: {
            OR: [
              enrolledClassIds.length > 0 ? { classId: { in: enrolledClassIds } } : { id: '__none__' },
              { assignments: { some: { studentId: student.id } } },
            ],
            status: { in: ['ACTIVE', 'COMPLETED', 'SCHEDULED'] },
          },
          include: {
            course: { select: { id: true, name: true, code: true } },
          },
          orderBy: { startAt: 'desc' },
        }),
        this.prisma.examAttempt.findMany({
          where: { studentId: student.id },
          include: {
            exam: {
              select: {
                id: true,
                title: true,
                totalScore: true,
                passingScore: true,
                startAt: true,
                endAt: true,
                course: { select: { name: true } },
              },
            },
          },
          orderBy: { createdAt: 'desc' },
        }),
        this.prisma.studyPlan.findMany({
          where: { studentId: student.id },
          include: { items: true },
          orderBy: { createdAt: 'desc' },
        }),
        this.prisma.workReport.findMany({
          where: { studentId: student.id },
          orderBy: { reportDate: 'desc' },
        }),
        this.prisma.task.findMany({
          where: { assigneeId: student.userId },
          orderBy: { createdAt: 'desc' },
        }),
        this.prisma.attendanceRecord.findMany({
          where: { studentId: student.id },
          include: {
            session: {
              include: {
                course: { select: { id: true, name: true } },
                class: { select: { id: true, name: true } },
              },
            },
          },
          orderBy: { session: { sessionDate: 'desc' } },
          take: 50,
        }),
      ]);

    // 2.5 Attendance Metrics
    const totalAttendanceRecords = attendanceRecords.length;
    const attPresentCount = attendanceRecords.filter((r) => r.status === 'PRESENT').length;
    const attAbsentCount = attendanceRecords.filter((r) => r.status === 'ABSENT').length;
    const attLateCount = attendanceRecords.filter((r) => r.status === 'LATE').length;
    const attExcusedCount = attendanceRecords.filter((r) => r.status === 'EXCUSED').length;
    const attendanceRate =
      totalAttendanceRecords > 0
        ? +((attPresentCount / totalAttendanceRecords) * 100).toFixed(1)
        : null;

    // 3. Assignment Metrics Calculation
    const totalAssignments = assignments.length;
    const submittedCount = submissions.length;
    const pendingAssignments = Math.max(0, totalAssignments - submittedCount);
    const overdueAssignments = assignments.filter((a) => {
      const isOverdue = a.dueDate && new Date(a.dueDate) < now;
      const notSubmitted = !submissions.some((s) => s.assignmentId === a.id);
      return isOverdue && notSubmitted;
    }).length;

    const gradedSubmissions = submissions.filter(
      (s) => s.score !== null && s.score !== undefined,
    );
    const averageAssignmentScore =
      gradedSubmissions.length > 0
        ? +(
            gradedSubmissions.reduce((sum, s) => sum + (s.score || 0), 0) /
            gradedSubmissions.length
          ).toFixed(2)
        : null;

    // 4. Exam Metrics Calculation
    const assignedExamsCount = exams.length;
    const completedAttempts = attempts.filter(
      (a) =>
        a.status === 'SUBMITTED' ||
        a.status === 'AUTO_SUBMITTED' ||
        a.status === 'GRADED',
    );
    const completedExamsCount = completedAttempts.length;
    const pendingExamsCount = Math.max(0, assignedExamsCount - completedExamsCount);

    const scoredAttempts = completedAttempts.filter(
      (a) => a.score !== null && a.score !== undefined,
    );
    const averageExamScore =
      scoredAttempts.length > 0
        ? +(
            scoredAttempts.reduce((sum, a) => sum + (a.score || 0), 0) /
            scoredAttempts.length
          ).toFixed(2)
        : null;

    // 5. Study Plan Metrics Calculation
    const allPlanItems = studyPlans.flatMap((p) => p.items);
    const activeStudyPlansCount = studyPlans.filter(
      (p) => new Date(p.endDate) >= now,
    ).length;
    const completedPlanItems = allPlanItems.filter(
      (i) => i.status === 'COMPLETED' || i.isCompleted,
    ).length;
    const inProgressPlanItems = allPlanItems.filter(
      (i) => i.status === 'IN_PROGRESS',
    ).length;
    const todoPlanItems = allPlanItems.filter(
      (i) => i.status === 'TODO' && !i.isCompleted,
    ).length;
    const missedPlanItems = allPlanItems.filter(
      (i) => i.status === 'MISSED',
    ).length;
    const planCompletionRate =
      allPlanItems.length > 0
        ? Math.round((completedPlanItems / allPlanItems.length) * 100)
        : 0;

    // 6. Work Report Metrics Calculation
    const totalStudyMinutes = workReports.reduce(
      (sum, r) => sum + (r.durationMinutes || 0),
      0,
    );
    const totalStudyHours = +(totalStudyMinutes / 60).toFixed(1);

    // 7. Task Metrics Calculation
    const totalTasks = tasks.length;
    const todoTasks = tasks.filter((t) => t.status === 'TODO').length;
    const inProgressTasks = tasks.filter((t) => t.status === 'IN_PROGRESS').length;
    const completedTasks = tasks.filter((t) => t.status === 'COMPLETED').length;
    const overdueTasks = tasks.filter(
      (t) =>
        t.status === 'OVERDUE' ||
        (t.status !== 'COMPLETED' && t.dueDate && new Date(t.dueDate) < now),
    ).length;

    // 8. Build Initial Timeline Events (Latest 10 Events)
    const rawEvents: TimelineEvent[] = [];

    // Add Exam Attempts
    for (const att of attempts) {
      rawEvents.push({
        id: `exam-${att.id}`,
        type: 'EXAM',
        title: `شرکت در آزمون: ${att.exam.title}`,
        description: att.exam.course?.name ? `درس ${att.exam.course.name}` : undefined,
        timestamp: (att.submittedAt || att.startedAt || att.createdAt).toISOString(),
        badgeVariant: att.isPassed ? 'success' : 'info',
        metadata: {
          score: att.score,
          totalScore: att.exam.totalScore,
          isPassed: att.isPassed,
          percentage: att.percentage,
          status: att.status,
        },
      });
    }

    // Add Assignment Submissions
    for (const sub of submissions) {
      rawEvents.push({
        id: `assign-${sub.id}`,
        type: 'ASSIGNMENT',
        title: `ارسال پاسخ تکلیف: ${sub.assignment.title}`,
        description: sub.assignment.course?.name
          ? `درس ${sub.assignment.course.name}`
          : undefined,
        timestamp: sub.submittedAt.toISOString(),
        badgeVariant: 'primary',
        metadata: {
          score: sub.score,
          status: sub.status,
          feedback: sub.feedback,
        },
      });
    }

    // Add Completed Study Plan Items
    for (const item of allPlanItems) {
      if (item.status === 'COMPLETED' || item.isCompleted) {
        rawEvents.push({
          id: `plan-item-${item.id}`,
          type: 'STUDY_PLAN',
          title: `تکمیل مبحث مطالعاتی: ${item.title}`,
          description: `درس ${item.subject} (${item.durationMinutes} دقیقه)`,
          timestamp: item.updatedAt.toISOString(),
          badgeVariant: 'success',
          metadata: {
            durationMinutes: item.durationMinutes,
            subject: item.subject,
          },
        });
      }
    }

    // Add Work Reports
    for (const rep of workReports) {
      rawEvents.push({
        id: `report-${rep.id}`,
        type: 'WORK_REPORT',
        title: `ثبت گزارش کار: ${rep.activity}`,
        description: `${rep.startTime} تا ${rep.endTime} (${rep.durationMinutes} دقیقه)`,
        timestamp: rep.reportDate.toISOString(),
        badgeVariant: 'warning',
        metadata: {
          durationMinutes: rep.durationMinutes,
          status: rep.status,
        },
      });
    }

    // Add Tasks
    for (const t of tasks) {
      rawEvents.push({
        id: `task-${t.id}`,
        type: 'TASK',
        title: `تسک: ${t.title}`,
        description: `اولویت: ${t.priority}`,
        timestamp: (t.completedAt || t.createdAt).toISOString(),
        badgeVariant: t.status === 'COMPLETED' ? 'success' : 'neutral',
        metadata: {
          status: t.status,
          priority: t.priority,
        },
      });
    }

    // Sort descending by timestamp
    rawEvents.sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
    );

    // 9. Privacy Check on National Code
    const canViewNationalCode =
      currentUser.role === Role.SUPER_ADMIN ||
      currentUser.role === Role.SCHOOL_ADMIN ||
      currentUser.id === student.userId;

    return {
      identity: {
        id: student.id,
        studentProfileId: student.id,
        userId: student.userId,
        firstName: student.user.firstName,
        lastName: student.user.lastName,
        fullName: `${student.user.firstName} ${student.user.lastName}`,
        username: student.user.username,
        email: student.user.email,
        phone: student.user.phone,
        nationalCode: canViewNationalCode ? student.user.nationalCode : undefined,
        studentNumber: student.studentNumber,
        gradeLevel: student.gradeLevel,
        major: student.major,
        isActive: student.user.isActive,
        createdAt: student.user.createdAt,
        school: school,
        counselor: student.counselor
          ? {
              id: student.counselor.id,
              userId: student.counselor.userId,
              name: `${student.counselor.user.firstName} ${student.counselor.user.lastName}`,
              specialization: student.counselor.specialization,
            }
          : null,
      },
      metrics: {
        averageExamScore,
        assignmentCompletionRate:
          totalAssignments > 0
            ? Math.round((submittedCount / totalAssignments) * 100)
            : 0,
        studyPlanCompletionRate: planCompletionRate,
        totalStudyHours,
        workReportsCount: workReports.length,
        openTasksCount: todoTasks + inProgressTasks,
        attendanceRate: attendanceRate !== null ? attendanceRate : 'N/A',
        attendanceTotalSessions: totalAttendanceRecords,
        attendancePresentCount: attPresentCount,
        attendanceAbsentCount: attAbsentCount,
      },
      academic: {
        classes: enrollments.map((e) => e.class),
        allCourses: Array.from(coursesMap.values()),
        allTeachers: Array.from(teachersMap.values()),
        currentClass: activeEnrollment
          ? {
              id: activeEnrollment.class.id,
              name: activeEnrollment.class.name,
              gradeLevel: activeEnrollment.class.gradeLevel,
              academicYear: activeEnrollment.class.academicYear,
              major: activeEnrollment.class.major,
              status: activeEnrollment.class.status,
            }
          : null,
        enrollments: enrollments.map((e) => ({
          enrollmentId: e.id,
          classId: e.class.id,
          className: e.class.name,
          academicYear: e.class.academicYear,
          enrolledAt: e.enrolledAt,
        })),
        courses: Array.from(coursesMap.values()),
        teachers: Array.from(teachersMap.values()),
      },
      assignments: {
        items: assignments,
        total: totalAssignments,
        submitted: submittedCount,
        pending: pendingAssignments,
        overdue: overdueAssignments,
        gradedCount: gradedSubmissions.length,
        averageScore: averageAssignmentScore,
        recentSubmissions: submissions.slice(0, 5).map((s) => ({
          id: s.id,
          assignmentTitle: s.assignment.title,
          courseName: s.assignment.course?.name || '—',
          score: s.score,
          status: s.status,
          submittedAt: s.submittedAt,
        })),
      },
      exams: {
        attempts: completedAttempts,
        assigned: assignedExamsCount,
        completed: completedExamsCount,
        pending: pendingExamsCount,
        averageScore: averageExamScore,
        recentResults: completedAttempts.slice(0, 5).map((a) => ({
          attemptId: a.id,
          examId: a.exam.id,
          examTitle: a.exam.title,
          courseName: a.exam.course?.name || '—',
          score: a.score,
          totalScore: a.exam.totalScore,
          percentage: a.percentage,
          isPassed: a.isPassed,
          submittedAt: a.submittedAt || a.startedAt,
        })),
      },
      study: {
        plans: studyPlans,
        activePlansCount: activeStudyPlansCount,
        totalItems: allPlanItems.length,
        completedItems: completedPlanItems,
        inProgressItems: inProgressPlanItems,
        todoItems: todoPlanItems,
        missedItems: missedPlanItems,
        completionRate: planCompletionRate,
      },
      studyPlans: {
        plans: studyPlans,
        activePlansCount: activeStudyPlansCount,
        totalItems: allPlanItems.length,
        completedItems: completedPlanItems,
        inProgressItems: inProgressPlanItems,
        todoItems: todoPlanItems,
        missedItems: missedPlanItems,
        completionRate: planCompletionRate,
      },
      reports: {
        items: workReports,
        totalReports: workReports.length,
        totalStudyMinutes,
        totalStudyHours,
      },
      workReports: {
        items: workReports,
        totalReports: workReports.length,
        totalStudyMinutes,
        totalStudyHours,
        recentReports: workReports.slice(0, 5).map((r) => ({
          id: r.id,
          reportDate: r.reportDate,
          activity: r.activity,
          durationMinutes: r.durationMinutes,
          status: r.status,
          startTime: r.startTime,
          endTime: r.endTime,
        })),
      },
      tasks: {
        items: tasks,
        total: totalTasks,
        todo: todoTasks,
        inProgress: inProgressTasks,
        completed: completedTasks,
        overdue: overdueTasks,
        recentTasks: tasks.slice(0, 5).map((t) => ({
          id: t.id,
          title: t.title,
          priority: t.priority,
          status: t.status,
          dueDate: t.dueDate,
        })),
      },
      timeline: {
        items: rawEvents.slice(0, 10),
        totalEvents: rawEvents.length,
      },
      attendance: {
        totalRecords: totalAttendanceRecords,
        presentCount: attPresentCount,
        absentCount: attAbsentCount,
        lateCount: attLateCount,
        excusedCount: attExcusedCount,
        attendanceRate,
        attendanceRateLabel: attendanceRate !== null ? `${attendanceRate}%` : 'N/A',
        recentRecords: attendanceRecords.slice(0, 15).map((r) => ({
          id: r.id,
          sessionId: r.sessionId,
          status: r.status,
          note: r.note,
          markedAt: r.markedAt,
          sessionDate: r.session?.sessionDate,
          startTime: r.session?.startTime,
          endTime: r.session?.endTime,
          courseName: r.session?.course?.name || '—',
          className: r.session?.class?.name || '—',
        })),
      },
    };
  }

  /**
   * Dedicated Paginated Academic Timeline
   */
  async getStudentTimeline(
    studentIdentifier: string,
    query: GetStudentTimelineDto,
    currentUser: any,
  ) {
    const student = await this.findStudentProfileWithUser(studentIdentifier);
    await this.validateStudentAccess(student, currentUser);

    const { isPaginated, page, limit, skip } = parsePagination(query);

    // Fetch all student event sources in parallel
    const [attempts, submissions, studyPlans, workReports, tasks] =
      await Promise.all([
        this.prisma.examAttempt.findMany({
          where: { studentId: student.id },
          include: {
            exam: {
              select: {
                title: true,
                totalScore: true,
                course: { select: { name: true } },
              },
            },
          },
          orderBy: { createdAt: 'desc' },
        }),
        this.prisma.assignmentSubmission.findMany({
          where: { studentId: student.id },
          include: {
            assignment: {
              select: {
                title: true,
                course: { select: { name: true } },
              },
            },
          },
          orderBy: { submittedAt: 'desc' },
        }),
        this.prisma.studyPlan.findMany({
          where: { studentId: student.id },
          include: { items: true },
        }),
        this.prisma.workReport.findMany({
          where: { studentId: student.id },
          orderBy: { reportDate: 'desc' },
        }),
        this.prisma.task.findMany({
          where: { assigneeId: student.userId },
          orderBy: { createdAt: 'desc' },
        }),
      ]);

    const events: TimelineEvent[] = [];

    // 1. Exam attempts
    for (const att of attempts) {
      if (!query.type || query.type === 'EXAM') {
        events.push({
          id: `exam-${att.id}`,
          type: 'EXAM',
          title: `شرکت در آزمون: ${att.exam.title}`,
          description: att.exam.course?.name ? `درس ${att.exam.course.name}` : undefined,
          timestamp: (att.submittedAt || att.startedAt || att.createdAt).toISOString(),
          badgeVariant: att.isPassed ? 'success' : 'info',
          metadata: {
            score: att.score,
            totalScore: att.exam.totalScore,
            isPassed: att.isPassed,
            percentage: att.percentage,
            status: att.status,
          },
        });
      }
    }

    // 2. Assignment submissions
    for (const sub of submissions) {
      if (!query.type || query.type === 'ASSIGNMENT') {
        events.push({
          id: `assign-${sub.id}`,
          type: 'ASSIGNMENT',
          title: `ارسال پاسخ تکلیف: ${sub.assignment.title}`,
          description: sub.assignment.course?.name
            ? `درس ${sub.assignment.course.name}`
            : undefined,
          timestamp: sub.submittedAt.toISOString(),
          badgeVariant: 'primary',
          metadata: {
            score: sub.score,
            status: sub.status,
          },
        });
      }
    }

    // 3. Completed Study Plan Items
    const allItems = studyPlans.flatMap((p) => p.items);
    for (const item of allItems) {
      if (!query.type || query.type === 'STUDY_PLAN') {
        if (item.status === 'COMPLETED' || item.isCompleted) {
          events.push({
            id: `plan-item-${item.id}`,
            type: 'STUDY_PLAN',
            title: `تکمیل مبحث مطالعاتی: ${item.title}`,
            description: `درس ${item.subject} (${item.durationMinutes} دقیقه)`,
            timestamp: item.updatedAt.toISOString(),
            badgeVariant: 'success',
            metadata: {
              durationMinutes: item.durationMinutes,
              subject: item.subject,
            },
          });
        }
      }
    }

    // 4. Work Reports
    for (const rep of workReports) {
      if (!query.type || query.type === 'WORK_REPORT') {
        events.push({
          id: `report-${rep.id}`,
          type: 'WORK_REPORT',
          title: `ثبت گزارش کار: ${rep.activity}`,
          description: `${rep.startTime} تا ${rep.endTime} (${rep.durationMinutes} دقیقه)`,
          timestamp: rep.reportDate.toISOString(),
          badgeVariant: 'warning',
          metadata: {
            durationMinutes: rep.durationMinutes,
            status: rep.status,
          },
        });
      }
    }

    // 5. Tasks
    for (const t of tasks) {
      if (!query.type || query.type === 'TASK') {
        events.push({
          id: `task-${t.id}`,
          type: 'TASK',
          title: `تسک: ${t.title}`,
          description: `اولویت: ${t.priority}`,
          timestamp: (t.completedAt || t.createdAt).toISOString(),
          badgeVariant: t.status === 'COMPLETED' ? 'success' : 'neutral',
          metadata: {
            status: t.status,
            priority: t.priority,
          },
        });
      }
    }

    // Sort descending by timestamp
    events.sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
    );

    const total = events.length;
    const paginatedEvents = isPaginated ? events.slice(skip, skip + limit) : events;

    return paginateResponse(paginatedEvents, total, page, limit, isPaginated);
  }
}

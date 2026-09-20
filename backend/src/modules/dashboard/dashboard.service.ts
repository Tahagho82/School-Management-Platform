import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { Role, TaskStatus, StudyPlanStatus, ExamStatus, AssignmentStatus } from '@prisma/client';
import { SAFE_USER_SELECT } from '../../common/utils/user-select.util';

@Injectable()
export class DashboardService {
  constructor(private prisma: PrismaService) {}

  async getStatsForUser(user: any) {
    const role = user.role as Role;

    switch (role) {
      case Role.SUPER_ADMIN:
        return this.getSuperAdminStats();
      case Role.SCHOOL_ADMIN:
        return this.getSchoolAdminStats(user.schoolId);
      case Role.VICE_PRINCIPAL:
        return this.getVicePrincipalStats(user.schoolId, user.id);
      case Role.TEACHER:
        return this.getTeacherStats(user.schoolId, user.teacherProfile?.id, user.id);
      case Role.COUNSELOR:
        return this.getCounselorStats(user.schoolId, user.counselorProfile?.id, user.id);
      case Role.STUDENT:
        return this.getStudentStats(user.schoolId, user.studentProfile?.id, user.id);
      default:
        return {};
    }
  }

  private async getSuperAdminStats() {
    const [schools, users, tasks] = await Promise.all([
      this.prisma.school.findMany({ select: { id: true, name: true, isActive: true } }),
      this.prisma.user.findMany({ select: { id: true, role: true, isActive: true } }),
      this.prisma.task.findMany({ select: { id: true, status: true, dueDate: true } }),
    ]);

    const now = new Date();
    const activeTasks = tasks.filter((t) => t.status === TaskStatus.TODO || t.status === TaskStatus.IN_PROGRESS).length;
    const overdueTasks = tasks.filter(
      (t) => (t.status === TaskStatus.TODO || t.status === TaskStatus.IN_PROGRESS) && t.dueDate && new Date(t.dueDate) < now,
    ).length;

    return {
      role: Role.SUPER_ADMIN,
      totalSchools: schools.length,
      activeSchools: schools.filter((s) => s.isActive).length,
      totalStudents: users.filter((u) => u.role === Role.STUDENT).length,
      totalTeachers: users.filter((u) => u.role === Role.TEACHER).length,
      totalCounselors: users.filter((u) => u.role === Role.COUNSELOR).length,
      totalAdmins: users.filter((u) => u.role === Role.SCHOOL_ADMIN).length,
      totalVicePrincipals: users.filter((u) => u.role === Role.VICE_PRINCIPAL).length,
      activeTasks,
      overdueTasks,
      schoolsList: schools,
    };
  }

  private async getSchoolAdminStats(schoolId?: string) {
    if (!schoolId) return {};

    const [school, users, classes, tasks, exams] = await Promise.all([
      this.prisma.school.findUnique({ where: { id: schoolId } }),
      this.prisma.user.findMany({ where: { schoolId }, select: { id: true, role: true } }),
      this.prisma.class.findMany({ where: { schoolId } }),
      this.prisma.task.findMany({ where: { schoolId } }),
      this.prisma.exam.findMany({ where: { schoolId } }),
    ]);

    const now = new Date();
    const activeTasks = tasks.filter((t) => t.status === TaskStatus.TODO || t.status === TaskStatus.IN_PROGRESS).length;
    const overdueTasks = tasks.filter(
      (t) => (t.status === TaskStatus.TODO || t.status === TaskStatus.IN_PROGRESS) && t.dueDate && new Date(t.dueDate) < now,
    ).length;

    return {
      role: Role.SCHOOL_ADMIN,
      schoolName: school?.name,
      schoolCode: school?.code,
      totalStudents: users.filter((u) => u.role === Role.STUDENT).length,
      totalTeachers: users.filter((u) => u.role === Role.TEACHER).length,
      totalCounselors: users.filter((u) => u.role === Role.COUNSELOR).length,
      totalClasses: classes.length,
      totalExams: exams.length,
      activeTasks,
      overdueTasks,
      maxCapacity: {
        students: school?.maxStudents,
        teachers: school?.maxTeachers,
        counselors: school?.maxCounselors,
        vicePrincipals: school?.maxVicePrincipals,
        users: school?.maxUsers,
      },
    };
  }

  private async getVicePrincipalStats(schoolId?: string, userId?: string) {
    if (!schoolId) return {};

    const [users, classes, myTasks] = await Promise.all([
      this.prisma.user.findMany({ where: { schoolId }, select: { role: true } }),
      this.prisma.class.findMany({ where: { schoolId } }),
      this.prisma.task.findMany({ where: { assigneeId: userId } }),
    ]);

    return {
      role: Role.VICE_PRINCIPAL,
      totalStudents: users.filter((u) => u.role === Role.STUDENT).length,
      totalTeachers: users.filter((u) => u.role === Role.TEACHER).length,
      totalClasses: classes.length,
      myActiveTasks: myTasks.filter((t) => t.status !== TaskStatus.COMPLETED).length,
      tasks: myTasks.slice(0, 5),
    };
  }

  private async getTeacherStats(schoolId?: string, teacherProfileId?: string, userId?: string) {
    const [classes, assignments, tasks, exams] = await Promise.all([
      this.prisma.class.findMany({
        where: { teacherId: teacherProfileId },
        include: { _count: { select: { enrollments: true } } },
      }),
      this.prisma.assignment.findMany({
        where: { teacherId: teacherProfileId },
        include: { submissions: true },
      }),
      this.prisma.task.findMany({ where: { assigneeId: userId } }),
      this.prisma.exam.findMany({
        where: { teacherId: teacherProfileId },
        include: { attempts: { where: { status: 'SUBMITTED' } } },
      }),
    ]);

    const totalStudents = classes.reduce((sum, c) => sum + c._count.enrollments, 0);
    const pendingReviews = assignments.reduce(
      (sum, a) => sum + a.submissions.filter((s) => s.status === 'SUBMITTED').length,
      0,
    );
    const pendingExamGrading = exams.reduce(
      (sum, e) => sum + e.attempts.length,
      0,
    );

    return {
      role: Role.TEACHER,
      totalClasses: classes.length,
      totalStudents,
      totalAssignments: assignments.length,
      totalExams: exams.length,
      pendingReviews,
      pendingExamGrading,
      activeTasks: tasks.filter((t) => t.status !== TaskStatus.COMPLETED).length,
      classes: classes.slice(0, 5),
      tasks: tasks.slice(0, 5),
    };
  }

  private async getCounselorStats(schoolId?: string, counselorProfileId?: string, userId?: string) {
    const [students, studyPlans, workReports, tasks] = await Promise.all([
      this.prisma.studentProfile.findMany({
        where: { counselorId: counselorProfileId },
        include: {
          user: true,
          workReports: {
            orderBy: { reportDate: 'desc' },
            take: 3,
          },
          studyPlans: {
            include: { items: true },
          },
          submissions: true,
        },
      }),
      this.prisma.studyPlan.findMany({
        where: { counselorId: counselorProfileId },
        include: { items: true },
      }),
      this.prisma.workReport.findMany({
        where: { student: { counselorId: counselorProfileId } },
        include: { student: { include: { user: { select: SAFE_USER_SELECT } } } },
        orderBy: { reportDate: 'desc' },
        take: 10,
      }),
      this.prisma.task.findMany({ where: { assigneeId: userId } }),
    ]);

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const studentsWithStatus = students.map((s) => {
      const hasReportToday = s.workReports.some((r) => new Date(r.reportDate) >= todayStart);
      const allItems = s.studyPlans.flatMap((p) => p.items);
      const missedCount = allItems.filter((i) => i.status === 'MISSED').length;
      const needsAttention = !hasReportToday || missedCount > 0;

      return {
        id: s.id,
        name: `${s.user.firstName} ${s.user.lastName}`,
        gradeLevel: s.gradeLevel,
        major: s.major,
        hasReportToday,
        missedTasksCount: missedCount,
        needsAttention,
        statusLabel: needsAttention ? 'نیازمند توجه' : 'پیشرفت مطلوب',
      };
    });

    const studentsNeedingAttention = studentsWithStatus.filter((s) => s.needsAttention).length;

    return {
      role: Role.COUNSELOR,
      totalStudents: students.length,
      activeStudyPlans: studyPlans.length,
      recentWorkReportsCount: workReports.length,
      recentWorkReports: workReports,
      studentsNeedingAttention,
      activeTasks: tasks.filter((t) => t.status !== TaskStatus.COMPLETED).length,
      studentsList: studentsWithStatus,
    };
  }

  async getStudentProgress(studentProfileId: string, currentUser?: any) {
    let resolvedId = studentProfileId;
    if (studentProfileId === 'me' && currentUser) {
      resolvedId = currentUser.studentProfile?.id || currentUser.id;
    }

    const student = await this.prisma.studentProfile.findFirst({
      where: {
        OR: [{ id: resolvedId }, { userId: resolvedId }],
      },
      include: {
        user: { select: SAFE_USER_SELECT },
        counselor: { include: { user: { select: SAFE_USER_SELECT } } },
      },
    });

    if (!student) {
      throw new NotFoundException('دانش‌آموز مورد نظر یافت نشد');
    }

    if (currentUser) {
      const studentSchoolId = student.schoolId || student.user.schoolId;

      if (currentUser.role === Role.SUPER_ADMIN) {
        // System-wide access allowed
      } else if (currentUser.role === Role.STUDENT) {
        if (
          currentUser.id !== student.userId &&
          currentUser.studentProfile?.id !== student.id
        ) {
          throw new ForbiddenException('شما اجازه مشاهده پرونده این دانش‌آموز را ندارید');
        }
      } else if (
        currentUser.role === Role.SCHOOL_ADMIN ||
        currentUser.role === Role.VICE_PRINCIPAL
      ) {
        if (studentSchoolId !== currentUser.schoolId) {
          throw new ForbiddenException('این دانش‌آموز متعلق به مدرسه شما نیست');
        }
      } else if (currentUser.role === Role.COUNSELOR) {
        if (
          !currentUser.counselorProfile ||
          student.counselorId !== currentUser.counselorProfile.id
        ) {
          throw new ForbiddenException('این دانش‌آموز به شما منتسب نشده است');
        }
      } else if (currentUser.role === Role.TEACHER) {
        const teacherProfileId = currentUser.teacherProfile?.id;
        if (!teacherProfileId) {
          throw new ForbiddenException('پروفایل دبیر یافت نشد');
        }
        const teachesStudent = await this.prisma.enrollment.findFirst({
          where: {
            studentId: student.id,
            class: {
              classTeachers: {
                some: { teacherId: teacherProfileId },
              },
            },
          },
        });
        if (!teachesStudent) {
          throw new ForbiddenException('شما مدرس کلاسی که این دانش‌آموز در آن ثبت‌نام دارد نیستید');
        }
      } else {
        throw new ForbiddenException('شما اجازه دسترسی به پرونده این دانش‌آموز را ندارید');
      }
    }

    const [studyPlans, workReports, submissions, enrolledClasses] = await Promise.all([
      this.prisma.studyPlan.findMany({
        where: { studentId: student.id },
        include: { items: true },
      }),
      this.prisma.workReport.findMany({
        where: { studentId: student.id },
        orderBy: { reportDate: 'desc' },
      }),
      this.prisma.assignmentSubmission.findMany({
        where: { studentId: student.id },
        include: { assignment: true },
      }),
      this.prisma.enrollment.findMany({
        where: { studentId: student.id },
        include: { class: { include: { assignments: true } } },
      }),
    ]);

    const allItems = studyPlans.flatMap((p) => p.items);
    const completedItems = allItems.filter((i) => i.status === 'COMPLETED' || i.isCompleted);
    const inProgressItems = allItems.filter((i) => i.status === 'IN_PROGRESS');
    const missedItems = allItems.filter((i) => i.status === 'MISSED');
    const todoItems = allItems.filter((i) => i.status === 'TODO' && !i.isCompleted);

    const totalStudyMinutes = workReports.reduce((sum, r) => sum + (r.durationMinutes || 0), 0);
    const totalStudyHours = +(totalStudyMinutes / 60).toFixed(1);

    const allClassAssignments = enrolledClasses.flatMap((e) => e.class?.assignments || []);
    const totalAssignments = allClassAssignments.length;
    const submittedCount = submissions.length;
    const lateSubmissionsCount = submissions.filter((s) => s.status === 'LATE').length;
    const reviewedSubmissionsCount = submissions.filter((s) => s.status === 'REVIEWED' || s.status === 'GRADED').length;
    const pendingAssignmentsCount = Math.max(0, totalAssignments - submittedCount);

    const isNeedsAttention =
      missedItems.length >= 2 ||
      pendingAssignmentsCount >= 2 ||
      (allItems.length > 0 && completedItems.length / allItems.length < 0.5);

    const canViewSensitive =
      !currentUser ||
      currentUser.role === Role.SUPER_ADMIN ||
      currentUser.role === Role.SCHOOL_ADMIN ||
      currentUser.id === student.userId;

    return {
      student: {
        id: student.id,
        name: `${student.user.firstName} ${student.user.lastName}`,
        nationalCode: canViewSensitive ? student.user.nationalCode : undefined,
        gradeLevel: student.gradeLevel,
        major: student.major,
        studentNumber: student.studentNumber,
      },
      studyPlanStats: {
        totalPlans: studyPlans.length,
        totalItems: allItems.length,
        completedItems: completedItems.length,
        inProgressItems: inProgressItems.length,
        missedItems: missedItems.length,
        todoItems: todoItems.length,
        completionRate: allItems.length > 0 ? Math.round((completedItems.length / allItems.length) * 100) : 0,
      },
      workReportStats: {
        totalReports: workReports.length,
        totalMinutes: totalStudyMinutes,
        totalHours: totalStudyHours,
        recentReports: workReports.slice(0, 5),
      },
      assignmentStats: {
        totalAssignments,
        submittedCount,
        lateSubmissionsCount,
        reviewedSubmissionsCount,
        pendingAssignmentsCount,
      },
      statusBadge: isNeedsAttention ? 'NEEDS_ATTENTION' : 'GOOD_PROGRESS',
      statusLabel: isNeedsAttention ? 'نیازمند توجه و پیگیری' : 'پیشرفت مطلوب و منظم',
    };
  }

  private async getStudentStats(schoolId?: string, studentProfileId?: string, userId?: string) {
    if (!studentProfileId) return {};

    // Get today's day of week (0=Saturday ... 6=Friday in Persian week)
    // Javascript getDay(): 0=Sunday, 1=Monday, ..., 6=Saturday
    // So Saturday is (day + 1) % 7
    const jsDay = new Date().getDay();
    const persianDayOfWeek = (jsDay + 1) % 7;

    const [studyPlans, assignments, workReports, tasks, examAssignments] = await Promise.all([
      this.prisma.studyPlan.findMany({
        where: { studentId: studentProfileId },
        include: {
          items: {
            where: { dayOfWeek: persianDayOfWeek },
            orderBy: { scheduledTime: 'asc' },
          },
        },
      }),
      this.prisma.assignment.findMany({
        where: {
          class: { enrollments: { some: { studentId: studentProfileId } } },
        },
        include: {
          submissions: { where: { studentId: studentProfileId } },
        },
      }),
      this.prisma.workReport.findMany({
        where: { studentId: studentProfileId },
        orderBy: { reportDate: 'desc' },
        take: 5,
      }),
      this.prisma.task.findMany({
        where: { assigneeId: userId },
      }),
      this.prisma.examAssignment.findMany({
        where: {
          studentId: studentProfileId,
          status: { in: ['ASSIGNED', 'IN_PROGRESS'] },
        },
      }),
    ]);

    const todayItems = studyPlans.flatMap((p) => p.items);
    const pendingAssignments = assignments.filter((a) => a.submissions.length === 0);
    const totalStudyMinutesThisWeek = workReports.reduce((sum, r) => sum + r.durationMinutes, 0);

    return {
      role: Role.STUDENT,
      todayPlanItems: todayItems,
      todayTotalItemsCount: todayItems.length,
      todayCompletedItemsCount: todayItems.filter((i) => i.isCompleted).length,
      pendingAssignmentsCount: pendingAssignments.length,
      pendingAssignments: pendingAssignments.slice(0, 3),
      activeExamsCount: examAssignments.length,
      recentWorkReports: workReports,
      totalStudyMinutesThisWeek,
      myTasksCount: tasks.filter((t) => t.status !== TaskStatus.COMPLETED).length,
    };
  }

  // =============================================================
  // PHASE 9.5: MANAGEMENT INTELLIGENCE METHODS
  // =============================================================

  private getTimeRangeFilter(timeRange?: string) {
    if (!timeRange || timeRange === 'all_time') return undefined;

    const now = new Date();
    let startDate: Date;

    if (timeRange === 'today') {
      startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
    } else if (timeRange === 'this_week') {
      startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    } else if (timeRange === 'this_month') {
      startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    } else {
      return undefined;
    }

    return { gte: startDate };
  }

  // -------------------------------------------------------------
  // 1. SUPER ADMIN SYSTEM MANAGEMENT INTELLIGENCE
  // -------------------------------------------------------------
  async getSystemManagement(currentUser: any, query: any = {}) {
    if (!currentUser || currentUser.role !== Role.SUPER_ADMIN) {
      throw new ForbiddenException('فقط مدیر کل سامانه مجاز به مشاهده داشبورد مدیریت کلان است');
    }

    const schoolId = query.schoolId && query.schoolId !== 'ALL' ? query.schoolId : undefined;
    const timeRange = query.timeRange;
    const dateFilter = this.getTimeRangeFilter(timeRange);

    // 1. Schools KPI
    const schoolWhere: any = {};
    if (schoolId) schoolWhere.id = schoolId;
    const [totalSchools, activeSchools] = await Promise.all([
      this.prisma.school.count({ where: schoolWhere }),
      this.prisma.school.count({ where: { ...schoolWhere, isActive: true } }),
    ]);
    const inactiveSchools = totalSchools - activeSchools;

    // 2. Users by role
    const userWhere: any = { isActive: true };
    if (schoolId) userWhere.schoolId = schoolId;
    const userRoleCounts = await this.prisma.user.groupBy({
      by: ['role'],
      where: userWhere,
      _count: { id: true },
    });
    const userRoleMap: Record<string, number> = {};
    userRoleCounts.forEach((u) => {
      userRoleMap[u.role] = u._count.id;
    });

    // 3. Academic counts
    const classWhere: any = {};
    if (schoolId) classWhere.schoolId = schoolId;
    const courseWhere: any = {};
    if (schoolId) courseWhere.schoolId = schoolId;
    const enrollmentWhere: any = {};
    if (schoolId) enrollmentWhere.class = { schoolId };

    const [totalClasses, totalCourses, totalEnrollments] = await Promise.all([
      this.prisma.class.count({ where: classWhere }),
      this.prisma.course.count({ where: courseWhere }),
      this.prisma.enrollment.count({ where: enrollmentWhere }),
    ]);

    // 4. Assignments & Exams
    const assignWhere: any = {};
    if (schoolId) assignWhere.class = { schoolId };
    if (dateFilter) assignWhere.createdAt = dateFilter;

    const subWhere: any = {};
    if (schoolId) subWhere.assignment = { class: { schoolId } };
    if (dateFilter) subWhere.submittedAt = dateFilter;

    const examWhere: any = {};
    if (schoolId) examWhere.schoolId = schoolId;
    if (dateFilter) examWhere.createdAt = dateFilter;

    const attemptWhere: any = {};
    if (schoolId) attemptWhere.exam = { schoolId };
    if (dateFilter) attemptWhere.createdAt = dateFilter;

    const [totalAssignments, totalSubmissions, totalExams, totalExamAttempts, examStats, passedAttemptsCount] = await Promise.all([
      this.prisma.assignment.count({ where: assignWhere }),
      this.prisma.assignmentSubmission.count({ where: subWhere }),
      this.prisma.exam.count({ where: examWhere }),
      this.prisma.examAttempt.count({ where: attemptWhere }),
      this.prisma.examAttempt.aggregate({
        where: {
          ...attemptWhere,
          status: { in: ['SUBMITTED', 'AUTO_SUBMITTED', 'GRADED'] },
          score: { not: null },
        },
        _avg: { score: true },
        _count: { id: true },
      }),
      this.prisma.examAttempt.count({
        where: {
          ...attemptWhere,
          status: { in: ['SUBMITTED', 'AUTO_SUBMITTED', 'GRADED'] },
          OR: [{ isPassed: true }, { score: { gte: 10 } }],
        },
      }),
    ]);

    const scoredAttempts = examStats._count.id;
    const averageExamScore = examStats._avg.score !== null ? +examStats._avg.score.toFixed(2) : null;
    const passRate = scoredAttempts > 0 ? +((passedAttemptsCount / scoredAttempts) * 100).toFixed(1) : null;

    // 5. Counseling: Study Plans & Work Reports
    const planWhere: any = {};
    if (schoolId) planWhere.student = { schoolId };
    if (dateFilter) planWhere.createdAt = dateFilter;

    const reportWhere: any = {};
    if (schoolId) reportWhere.schoolId = schoolId;
    if (dateFilter) reportWhere.reportDate = dateFilter;

    const [planCounts, reportStats] = await Promise.all([
      this.prisma.studyPlan.groupBy({
        by: ['status'],
        where: planWhere,
        _count: { id: true },
      }),
      this.prisma.workReport.aggregate({
        where: reportWhere,
        _sum: { durationMinutes: true },
        _count: { id: true },
      }),
    ]);

    const planMap: Record<string, number> = {};
    planCounts.forEach((p) => {
      planMap[p.status] = p._count.id;
    });
    const totalStudyPlans = Object.values(planMap).reduce((a, b) => a + b, 0);
    const activeStudyPlans = planMap[StudyPlanStatus.ACTIVE] || 0;
    const completedStudyPlans = planMap[StudyPlanStatus.COMPLETED] || 0;

    // Study plan items completion rate
    const itemCounts = await this.prisma.studyPlanItem.findMany({
      where: schoolId ? { studyPlan: { schoolId } } : {},
      select: { status: true, isCompleted: true },
    });
    const totalItems = itemCounts.length;
    const completedItems = itemCounts.filter((i) => i.isCompleted || i.status === 'COMPLETED').length;
    const studyPlanCompletionRate = totalItems > 0 ? +((completedItems / totalItems) * 100).toFixed(1) : null;

    const totalWorkReports = reportStats._count.id;
    const totalStudyMinutes = reportStats._sum.durationMinutes || 0;
    const totalStudyHours = +(totalStudyMinutes / 60).toFixed(1);

    // 6. Distributions / Charts
    const [schoolsDistribution, classesDistribution, assignmentSubDist, examStatusDist] = await Promise.all([
      this.prisma.school.findMany({
        select: {
          id: true,
          name: true,
          _count: {
            select: {
              users: { where: { role: Role.STUDENT, isActive: true } },
            },
          },
        },
        orderBy: { name: 'asc' },
        take: 10,
      }),
      this.prisma.class.findMany({
        where: classWhere,
        select: {
          id: true,
          name: true,
          gradeLevel: true,
          school: { select: { name: true } },
          _count: { select: { enrollments: true } },
        },
        orderBy: { enrollments: { _count: 'desc' } },
        take: 10,
      }),
      this.prisma.assignmentSubmission.groupBy({
        by: ['status'],
        where: schoolId ? { assignment: { class: { schoolId } } } : {},
        _count: { id: true },
      }),
      this.prisma.exam.groupBy({
        by: ['status'],
        where: schoolId ? { schoolId } : {},
        _count: { id: true },
      }),
    ]);

    const assignmentStatusDistribution: Record<string, number> = {
      PENDING: 0,
      SUBMITTED: 0,
      REVIEWED: 0,
      GRADED: 0,
      LATE: 0,
      RETURNED: 0,
    };
    assignmentSubDist.forEach((s) => {
      assignmentStatusDistribution[s.status] = s._count.id;
    });

    const examStatusDistribution: Record<string, number> = {
      DRAFT: 0,
      SCHEDULED: 0,
      ACTIVE: 0,
      COMPLETED: 0,
      CANCELLED: 0,
    };
    examStatusDist.forEach((e) => {
      examStatusDistribution[e.status] = e._count.id;
    });

    return {
      kpis: {
        schools: {
          total: totalSchools,
          active: activeSchools,
          inactive: inactiveSchools,
        },
        users: {
          totalStudents: userRoleMap[Role.STUDENT] || 0,
          totalTeachers: userRoleMap[Role.TEACHER] || 0,
          totalCounselors: userRoleMap[Role.COUNSELOR] || 0,
          totalVicePrincipals: userRoleMap[Role.VICE_PRINCIPAL] || 0,
          totalSchoolAdmins: userRoleMap[Role.SCHOOL_ADMIN] || 0,
          totalParents: userRoleMap[Role.PARENT] || 0,
        },
        academic: {
          totalClasses,
          totalCourses,
          totalEnrollments,
        },
        education: {
          totalAssignments,
          totalSubmissions,
          totalExams,
          totalExamAttempts,
          averageExamScore,
          passRate: passRate !== null ? passRate : 'N/A',
        },
        counseling: {
          totalStudyPlans,
          activeStudyPlans,
          completedStudyPlans,
          studyPlanCompletionRate: studyPlanCompletionRate !== null ? studyPlanCompletionRate : 'N/A',
          totalWorkReports,
          totalStudyHours,
        },
      },
      charts: {
        studentsBySchool: schoolsDistribution.map((s) => ({
          schoolId: s.id,
          schoolName: s.name,
          studentCount: s._count.users,
        })),
        studentsByClass: classesDistribution.map((c) => ({
          classId: c.id,
          className: c.name,
          schoolName: c.school?.name,
          gradeLevel: c.gradeLevel,
          studentCount: c._count.enrollments,
        })),
        assignmentStatusDistribution,
        examStatusDistribution,
      },
      filters: {
        schoolId: schoolId || 'ALL',
        timeRange: timeRange || 'all_time',
      },
    };
  }

  // -------------------------------------------------------------
  // 2. SCHOOL ADMIN / VICE PRINCIPAL MANAGEMENT INTELLIGENCE
  // -------------------------------------------------------------
  async getSchoolManagement(currentUser: any, query: any = {}) {
    if (!currentUser) throw new ForbiddenException('دسترسی غیرمجاز');

    const allowedRoles = [Role.SUPER_ADMIN, Role.SCHOOL_ADMIN, Role.VICE_PRINCIPAL];
    if (!allowedRoles.includes(currentUser.role)) {
      throw new ForbiddenException('دسترسی به داشبورد مدیریتی مدرسه برای این نقش مجاز نیست');
    }

    let schoolId = currentUser.schoolId;
    if (currentUser.role === Role.SUPER_ADMIN) {
      schoolId = query.schoolId && query.schoolId !== 'ALL' ? query.schoolId : schoolId;
      if (!schoolId) {
        const firstSchool = await this.prisma.school.findFirst({ select: { id: true } });
        schoolId = firstSchool?.id;
      }
    } else {
      if (query.schoolId && query.schoolId !== currentUser.schoolId) {
        throw new ForbiddenException('شما مجاز به مشاهده داده‌های مدرسه دیگر نیستید');
      }
      schoolId = currentUser.schoolId;
    }

    if (!schoolId) {
      throw new BadRequestException('شناسه مدرسه مشخص نیست');
    }

    const school = await this.prisma.school.findUnique({
      where: { id: schoolId },
      select: {
        id: true,
        name: true,
        code: true,
        isActive: true,
        maxStudents: true,
        maxTeachers: true,
        maxCounselors: true,
        maxVicePrincipals: true,
        maxUsers: true,
      },
    });
    if (!school) throw new NotFoundException('مدرسه یافت نشد');

    const timeRange = query.timeRange;
    const dateFilter = this.getTimeRangeFilter(timeRange);
    const classIdFilter = query.classId && query.classId !== 'ALL' ? query.classId : undefined;
    const courseIdFilter = query.courseId && query.courseId !== 'ALL' ? query.courseId : undefined;

    // 1. School Users Capacity vs Active
    const userRoleCounts = await this.prisma.user.groupBy({
      by: ['role'],
      where: { schoolId, isActive: true },
      _count: { id: true },
    });
    const userRoleMap: Record<string, number> = {};
    userRoleCounts.forEach((u) => { userRoleMap[u.role] = u._count.id; });

    // 2. Classes & Courses
    const classWhere: any = { schoolId };
    if (classIdFilter) classWhere.id = classIdFilter;
    const courseWhere: any = { schoolId };
    if (courseIdFilter) courseWhere.id = courseIdFilter;

    const [classesCount, coursesCount] = await Promise.all([
      this.prisma.class.count({ where: classWhere }),
      this.prisma.course.count({ where: courseWhere }),
    ]);

    // 3. Assignments Metrics
    const assignWhere: any = { class: { schoolId } };
    if (classIdFilter) assignWhere.classId = classIdFilter;
    if (courseIdFilter) assignWhere.courseId = courseIdFilter;
    if (dateFilter) assignWhere.createdAt = dateFilter;

    const assignments = await this.prisma.assignment.findMany({
      where: assignWhere,
      select: {
        id: true,
        class: {
          select: {
            _count: { select: { enrollments: true } },
          },
        },
        _count: {
          select: { submissions: true },
        },
      },
    });

    const totalAssignments = assignments.length;
    const expectedSubmissions = assignments.reduce((sum, a) => sum + a.class._count.enrollments, 0);
    const totalSubmissions = assignments.reduce((sum, a) => sum + a._count.submissions, 0);

    const subStatusCounts = await this.prisma.assignmentSubmission.groupBy({
      by: ['status'],
      where: { assignment: assignWhere },
      _count: { id: true },
    });
    const assignmentStatusDistribution: Record<string, number> = {
      PENDING: 0,
      SUBMITTED: 0,
      REVIEWED: 0,
      GRADED: 0,
      LATE: 0,
      RETURNED: 0,
    };
    subStatusCounts.forEach((s) => {
      assignmentStatusDistribution[s.status] = s._count.id;
    });

    const pendingSubmissions = Math.max(0, expectedSubmissions - totalSubmissions);
    const lateSubmissions = assignmentStatusDistribution['LATE'] || 0;
    const gradedSubmissions = (assignmentStatusDistribution['GRADED'] || 0) + (assignmentStatusDistribution['REVIEWED'] || 0);
    const submissionRate = expectedSubmissions > 0 ? +((totalSubmissions / expectedSubmissions) * 100).toFixed(1) : 0;

    // 4. Exams Metrics
    const examWhere: any = { schoolId };
    if (courseIdFilter) examWhere.courseId = courseIdFilter;
    if (dateFilter) examWhere.createdAt = dateFilter;

    const [examCountsByStatus, examAttemptsStats, passedAttemptsCount] = await Promise.all([
      this.prisma.exam.groupBy({
        by: ['status'],
        where: examWhere,
        _count: { id: true },
      }),
      this.prisma.examAttempt.aggregate({
        where: {
          exam: examWhere,
          status: { in: ['SUBMITTED', 'AUTO_SUBMITTED', 'GRADED'] },
          score: { not: null },
        },
        _avg: { score: true },
        _max: { score: true },
        _min: { score: true },
        _count: { id: true },
      }),
      this.prisma.examAttempt.count({
        where: {
          exam: examWhere,
          status: { in: ['SUBMITTED', 'AUTO_SUBMITTED', 'GRADED'] },
          OR: [{ isPassed: true }, { score: { gte: 10 } }],
        },
      }),
    ]);

    const examStatusMap: Record<string, number> = {};
    examCountsByStatus.forEach((e) => { examStatusMap[e.status] = e._count.id; });
    const totalExams = Object.values(examStatusMap).reduce((a, b) => a + b, 0);
    const upcomingExams = examStatusMap[ExamStatus.SCHEDULED] || 0;
    const activeExams = examStatusMap[ExamStatus.ACTIVE] || 0;
    const completedExams = examStatusMap[ExamStatus.COMPLETED] || 0;
    const cancelledExams = examStatusMap[ExamStatus.CANCELLED] || 0;

    const scoredAttempts = examAttemptsStats._count.id;
    const averageExamScore = examAttemptsStats._avg.score !== null ? +examAttemptsStats._avg.score.toFixed(2) : null;
    const highestScore = examAttemptsStats._max.score !== null ? +examAttemptsStats._max.score.toFixed(2) : null;
    const lowestScore = examAttemptsStats._min.score !== null ? +examAttemptsStats._min.score.toFixed(2) : null;
    const passRate = scoredAttempts > 0 ? +((passedAttemptsCount / scoredAttempts) * 100).toFixed(1) : null;
    const failRate = scoredAttempts > 0 && passRate !== null ? +(100 - passRate).toFixed(1) : null;

    // 5. Counseling & Study Plans Metrics
    const planWhere: any = { student: { schoolId } };
    if (dateFilter) planWhere.createdAt = dateFilter;

    const [planCounts, planItems, reportStats] = await Promise.all([
      this.prisma.studyPlan.groupBy({
        by: ['status'],
        where: planWhere,
        _count: { id: true },
      }),
      this.prisma.studyPlanItem.findMany({
        where: { studyPlan: { schoolId } },
        select: { status: true, isCompleted: true },
      }),
      this.prisma.workReport.aggregate({
        where: {
          schoolId,
          ...(dateFilter ? { reportDate: dateFilter } : {}),
        },
        _sum: { durationMinutes: true },
        _count: { id: true },
      }),
    ]);

    const planMap: Record<string, number> = {};
    planCounts.forEach((p) => { planMap[p.status] = p._count.id; });
    const activeStudyPlans = planMap[StudyPlanStatus.ACTIVE] || 0;
    const completedStudyPlans = planMap[StudyPlanStatus.COMPLETED] || 0;

    const studyPlanItemsDistribution: Record<string, number> = {
      TODO: 0,
      IN_PROGRESS: 0,
      COMPLETED: 0,
      MISSED: 0,
    };
    planItems.forEach((item) => {
      studyPlanItemsDistribution[item.status] = (studyPlanItemsDistribution[item.status] || 0) + 1;
    });
    const totalPlanItems = planItems.length;
    const completedPlanItems = planItems.filter((i) => i.isCompleted || i.status === 'COMPLETED').length;
    const studyPlanCompletionRate = totalPlanItems > 0 ? +((completedPlanItems / totalPlanItems) * 100).toFixed(1) : null;

    const totalWorkReports = reportStats._count.id;
    const totalStudyMinutes = reportStats._sum.durationMinutes || 0;
    const totalStudyHours = +(totalStudyMinutes / 60).toFixed(1);
    const activeStudentsCount = userRoleMap[Role.STUDENT] || 0;
    const averageDailyStudyMinutes = activeStudentsCount > 0 ? Math.round(totalStudyMinutes / activeStudentsCount) : 0;

    // 5.5 Attendance Metrics
    const attendanceWhere: any = { schoolId };
    if (classIdFilter) attendanceWhere.session = { classId: classIdFilter };
    if (dateFilter) {
      attendanceWhere.session = {
        ...(attendanceWhere.session || {}),
        sessionDate: dateFilter,
      };
    }

    const [attendanceStatusCounts, schoolSessionsCount] = await Promise.all([
      this.prisma.attendanceRecord.groupBy({
        by: ['status'],
        where: attendanceWhere,
        _count: { id: true },
      }),
      this.prisma.classSession.count({
        where: {
          schoolId,
          ...(classIdFilter ? { classId: classIdFilter } : {}),
          ...(dateFilter ? { sessionDate: dateFilter } : {}),
        },
      }),
    ]);

    const attendanceMap: Record<string, number> = { PRESENT: 0, ABSENT: 0, LATE: 0, EXCUSED: 0 };
    attendanceStatusCounts.forEach((a) => { attendanceMap[a.status] = a._count.id; });
    const attendanceTotalRecords = Object.values(attendanceMap).reduce((a, b) => a + b, 0);
    const attendanceRate = attendanceTotalRecords > 0 ? +((attendanceMap.PRESENT / attendanceTotalRecords) * 100).toFixed(1) : null;

    // 6. Rule-Based Educational Review Indicators
    const studentsWithProfiles = await this.prisma.studentProfile.findMany({
      where: {
        schoolId,
        ...(classIdFilter ? { enrollments: { some: { classId: classIdFilter } } } : {}),
      },
      select: {
        id: true,
        gradeLevel: true,
        major: true,
        user: { select: SAFE_USER_SELECT },
        studyPlans: {
          where: { status: StudyPlanStatus.ACTIVE },
          select: {
            items: {
              select: { status: true, isCompleted: true },
            },
          },
        },
        enrollments: {
          select: {
            class: {
              select: {
                assignments: {
                  select: {
                    id: true,
                    submissions: {
                      where: { student: { schoolId } },
                      select: { studentId: true },
                    },
                  },
                },
              },
            },
          },
        },
      },
      take: 50,
    });

    const attentionStudents: any[] = [];
    for (const st of studentsWithProfiles) {
      const items = st.studyPlans.flatMap((p) => p.items);
      const missed = items.filter((i) => i.status === 'MISSED').length;
      const completed = items.filter((i) => i.isCompleted || i.status === 'COMPLETED').length;
      const compRate = items.length > 0 ? (completed / items.length) * 100 : 100;

      const totalClassAssignments = st.enrollments.flatMap((e) => e.class.assignments);
      const submittedAssignments = totalClassAssignments.filter((a) =>
        a.submissions.some((s) => s.studentId === st.id),
      ).length;
      const pendingAss = Math.max(0, totalClassAssignments.length - submittedAssignments);

      const triggers: string[] = [];
      if (missed >= 2) triggers.push(`${missed} فعالیت عقب‌افتاده در برنامه مطالعاتی`);
      if (pendingAss >= 2) triggers.push(`${pendingAss} تکلیف ارسال نشده`);
      if (items.length > 0 && compRate < 50) triggers.push(`نرخ تکمیل برنامه کمتر از ۵۰٪ (${Math.round(compRate)}%)`);

      if (triggers.length > 0) {
        attentionStudents.push({
          studentProfileId: st.id,
          studentName: `${st.user.firstName} ${st.user.lastName}`,
          gradeLevel: st.gradeLevel,
          major: st.major,
          triggers,
          missedCount: missed,
          pendingAssignmentsCount: pendingAss,
          completionRate: Math.round(compRate),
        });
      }
    }

    // 7. Distributions / Charts
    const [classesList, coursesList, examsPerformanceList] = await Promise.all([
      this.prisma.class.findMany({
        where: classWhere,
        select: {
          id: true,
          name: true,
          gradeLevel: true,
          academicYear: true,
          _count: { select: { enrollments: true, assignments: true, exams: true } },
        },
        orderBy: { enrollments: { _count: 'desc' } },
        take: 10,
      }),
      this.prisma.course.findMany({
        where: courseWhere,
        select: {
          id: true,
          name: true,
          code: true,
          _count: { select: { classTeachers: true, assignments: true, exams: true } },
        },
        take: 10,
      }),
      this.prisma.exam.findMany({
        where: examWhere,
        select: {
          id: true,
          title: true,
          totalScore: true,
          attempts: {
            where: { status: { in: ['SUBMITTED', 'AUTO_SUBMITTED', 'GRADED'] }, score: { not: null } },
            select: { score: true, isPassed: true },
          },
        },
        take: 8,
      }),
    ]);

    const examPerformance = examsPerformanceList.map((e) => {
      const attempts = e.attempts;
      const avg = attempts.length > 0 ? +(attempts.reduce((s, a) => s + (a.score || 0), 0) / attempts.length).toFixed(2) : null;
      const passed = attempts.filter((a) => a.isPassed === true || (a.score || 0) >= 10).length;
      const rate = attempts.length > 0 ? +((passed / attempts.length) * 100).toFixed(1) : null;
      return {
        examId: e.id,
        title: e.title,
        attemptCount: attempts.length,
        averageScore: avg,
        passRate: rate !== null ? rate : 'N/A',
      };
    });

    return {
      school: {
        id: school.id,
        name: school.name,
        code: school.code,
        capacity: {
          maxStudents: school.maxStudents,
          maxTeachers: school.maxTeachers,
          maxCounselors: school.maxCounselors,
          maxVicePrincipals: school.maxVicePrincipals,
          maxUsers: school.maxUsers,
        },
      },
      kpis: {
        users: {
          totalStudents: userRoleMap[Role.STUDENT] || 0,
          totalTeachers: userRoleMap[Role.TEACHER] || 0,
          totalCounselors: userRoleMap[Role.COUNSELOR] || 0,
          totalVicePrincipals: userRoleMap[Role.VICE_PRINCIPAL] || 0,
          totalSchoolAdmins: userRoleMap[Role.SCHOOL_ADMIN] || 0,
        },
        academic: {
          totalClasses: classesCount,
          totalCourses: coursesCount,
        },
        assignments: {
          totalAssignments,
          expectedSubmissions,
          submittedCount: totalSubmissions,
          pendingCount: pendingSubmissions,
          lateCount: lateSubmissions,
          gradedCount: gradedSubmissions,
          submissionRate,
        },
        exams: {
          totalExams,
          upcoming: upcomingExams,
          active: activeExams,
          completed: completedExams,
          cancelled: cancelledExams,
          attemptCount: scoredAttempts,
          averageScore: averageExamScore,
          highestScore,
          lowestScore,
          passRate: passRate !== null ? passRate : 'N/A',
          failRate: failRate !== null ? failRate : 'N/A',
        },
        counseling: {
          activeStudyPlans,
          completedStudyPlans,
          studyPlanCompletionRate: studyPlanCompletionRate !== null ? studyPlanCompletionRate : 'N/A',
          totalWorkReports,
          totalStudyHours,
          averageDailyStudyMinutes,
        },
        attendance: {
          totalSessions: schoolSessionsCount,
          totalRecords: attendanceTotalRecords,
          presentCount: attendanceMap.PRESENT,
          absentCount: attendanceMap.ABSENT,
          lateCount: attendanceMap.LATE,
          excusedCount: attendanceMap.EXCUSED,
          attendanceRate,
          attendanceRateLabel: attendanceRate !== null ? `${attendanceRate}%` : 'N/A',
        },
      },
      attention: {
        needsAttentionCount: attentionStudents.length,
        totalEvaluated: studentsWithProfiles.length,
        students: attentionStudents.slice(0, 10),
      },
      charts: {
        studentsByClass: classesList.map((c) => ({
          classId: c.id,
          className: c.name,
          gradeLevel: c.gradeLevel,
          studentCount: c._count.enrollments,
        })),
        studentsByCourse: coursesList.map((crs) => ({
          courseId: crs.id,
          courseName: crs.name,
          courseCode: crs.code,
          assignmentCount: crs._count.assignments,
          examCount: crs._count.exams,
        })),
        assignmentStatusDistribution,
        examPerformance,
        studyPlanItemsDistribution,
      },
      filters: {
        schoolId,
        classId: classIdFilter || 'ALL',
        courseId: courseIdFilter || 'ALL',
        timeRange: timeRange || 'all_time',
      },
    };
  }

  // -------------------------------------------------------------
  // 3. COUNSELOR MANAGEMENT INTELLIGENCE
  // -------------------------------------------------------------
  async getCounselorManagement(currentUser: any, query: any = {}) {
    if (!currentUser) throw new ForbiddenException('دسترسی غیرمجاز');

    const allowedRoles = [Role.SUPER_ADMIN, Role.SCHOOL_ADMIN, Role.VICE_PRINCIPAL, Role.COUNSELOR];
    if (!allowedRoles.includes(currentUser.role)) {
      throw new ForbiddenException('دسترسی به داشبورد مشاور برای این نقش مجاز نیست');
    }

    let counselorProfileId: string | undefined;

    if (currentUser.role === Role.COUNSELOR) {
      counselorProfileId = currentUser.counselorProfile?.id;
      if (!counselorProfileId) {
        throw new ForbiddenException('پروفایل مشاوره یافت نشد');
      }
      if (query.counselorId && query.counselorId !== counselorProfileId) {
        throw new ForbiddenException('شما مجاز به مشاهده داده‌های مشاور دیگر نیستید');
      }
    } else if (currentUser.role === Role.SCHOOL_ADMIN || currentUser.role === Role.VICE_PRINCIPAL) {
      if (query.counselorId) {
        const targetCounselor = await this.prisma.counselorProfile.findUnique({
          where: { id: query.counselorId },
          include: { user: true },
        });
        if (!targetCounselor || targetCounselor.user.schoolId !== currentUser.schoolId) {
          throw new ForbiddenException('مشاور مورد نظر متعلق به مدرسه شما نیست');
        }
        counselorProfileId = targetCounselor.id;
      }
    } else if (currentUser.role === Role.SUPER_ADMIN) {
      counselorProfileId = query.counselorId;
    }

    const studentWhere: any = {};
    if (counselorProfileId) {
      studentWhere.counselorId = counselorProfileId;
    } else if (currentUser.schoolId) {
      studentWhere.schoolId = currentUser.schoolId;
    }

    const timeRange = query.timeRange;
    const dateFilter = this.getTimeRangeFilter(timeRange);

    const students = await this.prisma.studentProfile.findMany({
      where: studentWhere,
      select: {
        id: true,
        gradeLevel: true,
        major: true,
        user: { select: SAFE_USER_SELECT },
        studyPlans: {
          select: {
            id: true,
            status: true,
            items: {
              select: { status: true, isCompleted: true },
            },
          },
        },
        workReports: {
          where: dateFilter ? { reportDate: dateFilter } : {},
          select: { durationMinutes: true, reportDate: true, status: true },
        },
      },
    });

    const myStudentsCount = students.length;
    const allPlans = students.flatMap((s) => s.studyPlans);
    const activeStudyPlansCount = allPlans.filter((p) => p.status === StudyPlanStatus.ACTIVE).length;
    const completedStudyPlansCount = allPlans.filter((p) => p.status === StudyPlanStatus.COMPLETED).length;

    const allItems = allPlans.flatMap((p) => p.items);
    const studyPlanStatusDistribution: Record<string, number> = {
      TODO: 0,
      IN_PROGRESS: 0,
      COMPLETED: 0,
      MISSED: 0,
    };
    allItems.forEach((i) => {
      studyPlanStatusDistribution[i.status] = (studyPlanStatusDistribution[i.status] || 0) + 1;
    });
    const completedItems = studyPlanStatusDistribution['COMPLETED'] || 0;
    const studyPlanCompletionRate = allItems.length > 0 ? +((completedItems / allItems.length) * 100).toFixed(1) : null;

    const allReports = students.flatMap((s) => s.workReports);
    const totalMinutes = allReports.reduce((s, r) => s + (r.durationMinutes || 0), 0);
    const totalStudyHours = +(totalMinutes / 60).toFixed(1);
    const averageDailyStudyMinutes = myStudentsCount > 0 ? Math.round(totalMinutes / myStudentsCount) : 0;
    const pendingWorkReportsCount = allReports.filter((r) => r.status === 'PLANNED').length;

    // Attention review
    const studentsProgress = students.map((s) => {
      const sItems = s.studyPlans.flatMap((p) => p.items);
      const missed = sItems.filter((i) => i.status === 'MISSED').length;
      const comp = sItems.filter((i) => i.isCompleted || i.status === 'COMPLETED').length;
      const compRate = sItems.length > 0 ? +((comp / sItems.length) * 100).toFixed(1) : 100;
      const sMins = s.workReports.reduce((sum, r) => sum + (r.durationMinutes || 0), 0);
      const sHours = +(sMins / 60).toFixed(1);

      const triggers: string[] = [];
      if (missed >= 2) triggers.push(`${missed} فعالیت عقب‌افتاده در برنامه`);
      if (sItems.length > 0 && compRate < 50) triggers.push(`تکمیل برنامه کمتر از ۵۰٪ (${compRate}%)`);

      const needsAttention = triggers.length > 0;

      return {
        studentProfileId: s.id,
        name: `${s.user.firstName} ${s.user.lastName}`,
        gradeLevel: s.gradeLevel,
        major: s.major,
        completionRate: compRate,
        studyHours: sHours,
        needsAttention,
        attentionReasons: triggers,
        statusBadge: needsAttention ? 'NEEDS_ATTENTION' : 'GOOD_PROGRESS',
        statusLabel: needsAttention ? 'نیازمند پیگیری و هدایت' : 'پیشرفت مطلوب',
      };
    });

    const needsAttentionCount = studentsProgress.filter((s) => s.needsAttention).length;

    return {
      kpis: {
        myStudentsCount,
        activeStudyPlansCount,
        completedStudyPlansCount,
        needsAttentionCount,
        studyPlanCompletionRate: studyPlanCompletionRate !== null ? studyPlanCompletionRate : 'N/A',
        totalStudyHours,
        averageDailyStudyMinutes,
        pendingWorkReportsCount,
      },
      charts: {
        studyPlanStatusDistribution,
      },
      studentsProgress,
      filters: {
        counselorId: counselorProfileId || 'ALL',
        timeRange: timeRange || 'all_time',
      },
    };
  }

  // -------------------------------------------------------------
  // 4. TEACHER MANAGEMENT INTELLIGENCE
  // -------------------------------------------------------------
  async getTeacherManagement(currentUser: any, query: any = {}) {
    if (!currentUser) throw new ForbiddenException('دسترسی غیرمجاز');

    const allowedRoles = [Role.SUPER_ADMIN, Role.SCHOOL_ADMIN, Role.VICE_PRINCIPAL, Role.TEACHER];
    if (!allowedRoles.includes(currentUser.role)) {
      throw new ForbiddenException('دسترسی به داشبورد دبیر برای این نقش مجاز نیست');
    }

    let teacherProfileId: string | undefined;
    if (currentUser.role === Role.TEACHER) {
      teacherProfileId = currentUser.teacherProfile?.id;
      if (!teacherProfileId) throw new ForbiddenException('پروفایل دبیر یافت نشد');
      if (query.teacherId && query.teacherId !== teacherProfileId) {
        throw new ForbiddenException('شما مجاز به مشاهده داده‌های دبیر دیگر نیستید');
      }
    } else if (currentUser.role === Role.SCHOOL_ADMIN || currentUser.role === Role.VICE_PRINCIPAL) {
      if (query.teacherId) {
        const targetTeacher = await this.prisma.teacherProfile.findUnique({
          where: { id: query.teacherId },
          include: { user: true },
        });
        if (!targetTeacher || targetTeacher.user.schoolId !== currentUser.schoolId) {
          throw new ForbiddenException('دبیر مورد نظر متعلق به مدرسه شما نیست');
        }
        teacherProfileId = targetTeacher.id;
      }
    } else if (currentUser.role === Role.SUPER_ADMIN) {
      teacherProfileId = query.teacherId;
    }

    const classWhere: any = {};
    if (teacherProfileId) {
      classWhere.OR = [
        { teacherId: teacherProfileId },
        { classTeachers: { some: { teacherId: teacherProfileId } } },
      ];
    } else if (currentUser.schoolId) {
      classWhere.schoolId = currentUser.schoolId;
    }

    if (query.classId && query.classId !== 'ALL') {
      const authorizedClass = await this.prisma.class.findFirst({
        where: { id: query.classId, ...classWhere },
      });
      if (!authorizedClass) {
        throw new ForbiddenException('شما مدرس این کلاس نیستید');
      }
      classWhere.id = query.classId;
    }

    const timeRange = query.timeRange;
    const dateFilter = this.getTimeRangeFilter(timeRange);

    const [classes, assignments, exams] = await Promise.all([
      this.prisma.class.findMany({
        where: classWhere,
        select: {
          id: true,
          name: true,
          gradeLevel: true,
          _count: { select: { enrollments: true } },
          enrollments: { select: { studentId: true } },
        },
      }),
      this.prisma.assignment.findMany({
        where: {
          ...(teacherProfileId ? { teacherId: teacherProfileId } : {}),
          ...(query.classId && query.classId !== 'ALL' ? { classId: query.classId } : { class: classWhere }),
          ...(query.courseId && query.courseId !== 'ALL' ? { courseId: query.courseId } : {}),
          ...(dateFilter ? { createdAt: dateFilter } : {}),
        },
        select: {
          id: true,
          title: true,
          submissions: {
            select: { id: true, status: true, score: true },
          },
        },
      }),
      this.prisma.exam.findMany({
        where: {
          ...(teacherProfileId ? { teacherId: teacherProfileId } : {}),
          ...(query.courseId && query.courseId !== 'ALL' ? { courseId: query.courseId } : {}),
          ...(dateFilter ? { createdAt: dateFilter } : {}),
        },
        select: {
          id: true,
          title: true,
          status: true,
          attempts: {
            where: { status: { in: ['SUBMITTED', 'AUTO_SUBMITTED', 'GRADED'] }, score: { not: null } },
            select: { score: true, isPassed: true },
          },
        },
      }),
    ]);

    // Unique students taught
    const studentSet = new Set<string>();
    classes.forEach((c) => c.enrollments.forEach((e) => studentSet.add(e.studentId)));
    const totalStudentsCount = studentSet.size;

    // Courses taught
    const coursesTaught = await this.prisma.classTeacher.findMany({
      where: {
        ...(teacherProfileId ? { teacherId: teacherProfileId } : {}),
        class: classWhere,
      },
      select: { courseId: true },
      distinct: ['courseId'],
    });
    const myCoursesCount = coursesTaught.filter((ct) => ct.courseId !== null).length;

    // Submissions
    const allSubmissions = assignments.flatMap((a) => a.submissions);
    const submissionStatusDistribution: Record<string, number> = {
      SUBMITTED: 0,
      REVIEWED: 0,
      GRADED: 0,
      LATE: 0,
      PENDING: 0,
    };
    allSubmissions.forEach((s) => {
      submissionStatusDistribution[s.status] = (submissionStatusDistribution[s.status] || 0) + 1;
    });
    const pendingSubmissionsCount = submissionStatusDistribution['SUBMITTED'] || 0;

    // Exams
    const upcomingExamsCount = exams.filter((e) => e.status === ExamStatus.SCHEDULED).length;
    const completedExamsCount = exams.filter((e) => e.status === ExamStatus.COMPLETED).length;
    const allAttempts = exams.flatMap((e) => e.attempts);
    const averageExamScore = allAttempts.length > 0 ? +(allAttempts.reduce((s, a) => s + (a.score || 0), 0) / allAttempts.length).toFixed(2) : null;

    const examScoresByExam = exams.map((e) => {
      const atts = e.attempts;
      const avg = atts.length > 0 ? +(atts.reduce((s, a) => s + (a.score || 0), 0) / atts.length).toFixed(2) : null;
      return {
        examId: e.id,
        title: e.title,
        submissionCount: atts.length,
        averageScore: avg,
      };
    });

    // Attendance
    const teacherAttendanceCounts = await this.prisma.attendanceRecord.groupBy({
      by: ['status'],
      where: {
        session: {
          ...(teacherProfileId ? { teacherId: teacherProfileId } : {}),
          ...(query.classId && query.classId !== 'ALL' ? { classId: query.classId } : { class: classWhere }),
          ...(query.courseId && query.courseId !== 'ALL' ? { courseId: query.courseId } : {}),
        },
      },
      _count: { id: true },
    });
    const teacherAttMap: Record<string, number> = { PRESENT: 0, ABSENT: 0, LATE: 0, EXCUSED: 0 };
    teacherAttendanceCounts.forEach((a) => { teacherAttMap[a.status] = a._count.id; });
    const teacherTotalAtt = Object.values(teacherAttMap).reduce((a, b) => a + b, 0);
    const teacherAttRate = teacherTotalAtt > 0 ? +((teacherAttMap.PRESENT / teacherTotalAtt) * 100).toFixed(1) : null;

    return {
      kpis: {
        myClassesCount: classes.length,
        myCoursesCount,
        totalStudentsCount,
        totalAssignmentsCount: assignments.length,
        pendingSubmissionsCount,
        upcomingExamsCount,
        completedExamsCount,
        averageExamScore,
        attendanceRate: teacherAttRate,
        attendanceRateLabel: teacherAttRate !== null ? `${teacherAttRate}%` : 'N/A',
      },
      charts: {
        studentsByClass: classes.map((c) => ({
          classId: c.id,
          className: c.name,
          studentCount: c._count.enrollments,
        })),
        submissionStatusDistribution,
        examScoresByExam,
      },
      filters: {
        classId: query.classId || 'ALL',
        courseId: query.courseId || 'ALL',
        timeRange: timeRange || 'all_time',
      },
    };
  }
}

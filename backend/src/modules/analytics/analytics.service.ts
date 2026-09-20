import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { Role, ExamAttemptStatus, StudyPlanStatus } from '@prisma/client';
import { SAFE_USER_SELECT } from '../../common/utils/user-select.util';
import { parsePagination, paginateResponse } from '../../common/utils/pagination.util';

export const ANALYTICS_CONFIG = {
  TREND_THRESHOLD_PERCENT: 3.0,
  ATTENTION_STUDY_PLAN_MIN_RATE: 50.0,
  ATTENTION_MISSED_ACTIVITIES_THRESHOLD: 2,
  ATTENTION_PENDING_ASSIGNMENTS_THRESHOLD: 2,
  ATTENTION_EXAM_PASS_MIN_RATE: 50.0,
};

@Injectable()
export class AnalyticsService {
  constructor(private readonly prisma: PrismaService) {}

  // -------------------------------------------------------------
  // HELPER: Resolve Student Profile with User Details
  // -------------------------------------------------------------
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

  // -------------------------------------------------------------
  // SCOPE ENFORCEMENT: Student Data Access Guard
  // -------------------------------------------------------------
  async validateStudentScope(student: any, currentUser: any) {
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
        throw new ForbiddenException('شما اجازه مشاهده اطلاعات تحلیلی این دانش‌آموز را ندارید');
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
        throw new ForbiddenException('شما اجازه دسترسی به تحلیل آموزشی این دانش‌آموز را ندارید');
      }
      return true;
    }

    const studentSchoolId = student.schoolId || student.user?.schoolId;

    if (
      currentUser.role === Role.SCHOOL_ADMIN ||
      currentUser.role === Role.VICE_PRINCIPAL
    ) {
      if (!studentSchoolId || studentSchoolId !== currentUser.schoolId) {
        throw new ForbiddenException('این دانش‌آموز متعلق به مدرسه شما نیست');
      }
      return true;
    }

    if (currentUser.role === Role.COUNSELOR) {
      const counselorProfileId = currentUser.counselorProfile?.id;
      if (!counselorProfileId || student.counselorId !== counselorProfileId) {
        throw new ForbiddenException('این دانش‌آموز به شما منتسب نشده است');
      }
      if (studentSchoolId && currentUser.schoolId && studentSchoolId !== currentUser.schoolId) {
        throw new ForbiddenException('این دانش‌آموز متعلق به مدرسه شما نیست');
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

    throw new ForbiddenException('شما اجازه دسترسی به تحلیل‌های این دانش‌آموز را ندارید');
  }

  // -------------------------------------------------------------
  // 1. STUDENT PERFORMANCE ENGINE (Overall Analytics)
  // -------------------------------------------------------------
  async getStudentAnalytics(studentIdentifier: string, currentUser: any) {
    const student = await this.findStudentProfileWithUser(studentIdentifier, currentUser);
    await this.validateStudentScope(student, currentUser);

    const [enrollments, attempts, submissions, studyPlans, workReports] = await Promise.all([
      this.prisma.enrollment.findMany({
        where: { studentId: student.id },
        include: {
          class: {
            include: {
              assignments: { select: { id: true, courseId: true } },
              exams: { select: { id: true, courseId: true, totalScore: true, passingScore: true } },
            },
          },
        },
      }),
      this.prisma.examAttempt.findMany({
        where: {
          studentId: student.id,
          status: { in: [ExamAttemptStatus.SUBMITTED, ExamAttemptStatus.AUTO_SUBMITTED, ExamAttemptStatus.GRADED] },
        },
        include: {
          exam: {
            select: { id: true, title: true, totalScore: true, passingScore: true, courseId: true },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.assignmentSubmission.findMany({
        where: { studentId: student.id },
        include: {
          assignment: { select: { id: true, title: true, courseId: true } },
        },
        orderBy: { submittedAt: 'desc' },
      }),
      this.prisma.studyPlan.findMany({
        where: { studentId: student.id },
        include: {
          items: {
            include: { course: { select: { id: true, name: true, code: true } } },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.workReport.findMany({
        where: { studentId: student.id },
        orderBy: { reportDate: 'desc' },
      }),
    ]);

    // Exam Metrics
    const totalClassExams = enrollments.flatMap((e) => e.class.exams);
    const uniqueExamIds = new Set(totalClassExams.map((x) => x.id));
    attempts.forEach((a) => uniqueExamIds.add(a.examId));
    const totalExams = uniqueExamIds.size;
    const completedExams = attempts.length;

    const validExamAttempts = attempts.filter(
      (a) => a.score !== null && a.score !== undefined,
    );

    let averageExamScore: number | null = null;
    let averageExamPercentage: number | null = null;
    let examPassRate: number | null = null;

    if (validExamAttempts.length > 0) {
      const percentages = validExamAttempts.map((a) => {
        if (a.percentage !== null && a.percentage !== undefined) return a.percentage;
        const total = a.exam?.totalScore || 20;
        return ((a.score || 0) / total) * 100;
      });
      const avgPct = percentages.reduce((s, p) => s + p, 0) / percentages.length;
      averageExamPercentage = +avgPct.toFixed(1);
      averageExamScore = +((avgPct / 100) * 20).toFixed(2);

      const passedCount = validExamAttempts.filter((a) => {
        if (a.isPassed !== null && a.isPassed !== undefined) return a.isPassed;
        const passing = a.exam?.passingScore || 10;
        return (a.score || 0) >= passing;
      }).length;
      examPassRate = +((passedCount / validExamAttempts.length) * 100).toFixed(1);
    }

    // Assignment Metrics
    const totalClassAssignments = enrollments.flatMap((e) => e.class.assignments);
    const uniqueAssignmentIds = new Set(totalClassAssignments.map((a) => a.id));
    submissions.forEach((s) => uniqueAssignmentIds.add(s.assignmentId));
    const totalAssignments = uniqueAssignmentIds.size;
    const submittedAssignments = submissions.length;
    const assignmentCompletionRate =
      totalAssignments > 0
        ? +((submittedAssignments / totalAssignments) * 100).toFixed(1)
        : 0;

    const scoredSubmissions = submissions.filter((s) => s.score !== null && s.score !== undefined);
    const averageAssignmentScore =
      scoredSubmissions.length > 0
        ? +(scoredSubmissions.reduce((sum, s) => sum + (s.score || 0), 0) / scoredSubmissions.length).toFixed(2)
        : null;

    // Study Plan & Work Reports Metrics
    const allPlanItems = studyPlans.flatMap((p) => p.items);
    const completedPlanItems = allPlanItems.filter((i) => i.isCompleted || i.status === 'COMPLETED');
    const missedPlanItems = allPlanItems.filter((i) => i.status === 'MISSED');
    const studyPlanCompletionRate =
      allPlanItems.length > 0
        ? +((completedPlanItems.length / allPlanItems.length) * 100).toFixed(1)
        : 0;

    const totalStudyMinutes = workReports.reduce((sum, r) => sum + (r.durationMinutes || 0), 0);
    const totalStudyHours = +(totalStudyMinutes / 60).toFixed(1);
    const workReportCount = workReports.length;

    // Trend Engine (30-day Window)
    const now = Date.now();
    const periodDays = 30;
    const currentWindowStart = new Date(now - periodDays * 86400000);
    const previousWindowStart = new Date(now - 2 * periodDays * 86400000);

    const currentAttempts = validExamAttempts.filter(
      (a) => new Date(a.createdAt || a.startedAt) >= currentWindowStart,
    );
    const previousAttempts = validExamAttempts.filter(
      (a) => {
        const d = new Date(a.createdAt || a.startedAt);
        return d >= previousWindowStart && d < currentWindowStart;
      },
    );

    let trendStatus: 'IMPROVING' | 'STABLE' | 'DECLINING' | 'NO_DATA' = 'NO_DATA';
    let currentPeriodAverage: number | null = null;
    let previousPeriodAverage: number | null = null;
    let scoreDifference: number | null = null;

    if (currentAttempts.length > 0 && previousAttempts.length > 0) {
      const getAvgPct = (list: typeof validExamAttempts) => {
        const pcts = list.map((a) => {
          if (a.percentage !== null && a.percentage !== undefined) return a.percentage;
          const total = a.exam?.totalScore || 20;
          return ((a.score || 0) / total) * 100;
        });
        return pcts.reduce((s, p) => s + p, 0) / pcts.length;
      };

      currentPeriodAverage = +getAvgPct(currentAttempts).toFixed(1);
      previousPeriodAverage = +getAvgPct(previousAttempts).toFixed(1);
      scoreDifference = +(currentPeriodAverage - previousPeriodAverage).toFixed(1);

      if (scoreDifference >= ANALYTICS_CONFIG.TREND_THRESHOLD_PERCENT) {
        trendStatus = 'IMPROVING';
      } else if (scoreDifference <= -ANALYTICS_CONFIG.TREND_THRESHOLD_PERCENT) {
        trendStatus = 'DECLINING';
      } else {
        trendStatus = 'STABLE';
      }
    } else if (validExamAttempts.length > 0) {
      // Data exists in only one period
      trendStatus = 'NO_DATA';
    }

    // Attention Indicator (Rule-Based)
    const attentionReasons: string[] = [];
    const pendingAssignmentsCount = Math.max(0, totalAssignments - submittedAssignments);

    if (allPlanItems.length > 0 && studyPlanCompletionRate < ANALYTICS_CONFIG.ATTENTION_STUDY_PLAN_MIN_RATE) {
      attentionReasons.push('نرخ تحقق برنامه مطالعاتی کمتر از ۵۰٪ است');
    }
    if (trendStatus === 'DECLINING') {
      attentionReasons.push('روند نمرات آزمون‌ها در بازه اخیر کاهشی است');
    }
    if (missedPlanItems.length >= ANALYTICS_CONFIG.ATTENTION_MISSED_ACTIVITIES_THRESHOLD) {
      attentionReasons.push(`${missedPlanItems.length} فعالیت مطالعاتی معوق یا انجام‌نشده`);
    }
    if (pendingAssignmentsCount >= ANALYTICS_CONFIG.ATTENTION_PENDING_ASSIGNMENTS_THRESHOLD) {
      attentionReasons.push(`${pendingAssignmentsCount} تکلیف ارسال‌نشده`);
    }
    if (examPassRate !== null && examPassRate < ANALYTICS_CONFIG.ATTENTION_EXAM_PASS_MIN_RATE) {
      attentionReasons.push('درصد قبولی در آزمون‌ها کمتر از ۵۰٪ است');
    }

    let attentionStatus: 'NEEDS_ATTENTION' | 'NORMAL' | 'NO_DATA' = 'NORMAL';
    if (totalExams === 0 && totalAssignments === 0 && allPlanItems.length === 0) {
      attentionStatus = 'NO_DATA';
    } else if (attentionReasons.length > 0) {
      attentionStatus = 'NEEDS_ATTENTION';
    }

    return {
      student: {
        id: student.id,
        userId: student.userId,
        fullName: `${student.user.firstName} ${student.user.lastName}`,
        gradeLevel: student.gradeLevel,
        major: student.major,
        studentNumber: student.studentNumber,
        counselorName: student.counselor ? `${student.counselor.user.firstName} ${student.counselor.user.lastName}` : null,
      },
      overall: {
        totalExams,
        completedExams,
        averageExamScore,
        averageExamPercentage,
        examPassRate,
        totalAssignments,
        submittedAssignments,
        assignmentCompletionRate,
        averageAssignmentScore,
        totalStudyMinutes,
        totalStudyHours,
        studyPlanCompletionRate,
        workReportCount,
      },
      trend: {
        periodDays,
        status: trendStatus,
        currentPeriodAverage,
        previousPeriodAverage,
        difference: scoreDifference,
      },
      attention: {
        status: attentionStatus,
        reasons: attentionReasons,
      },
      performanceSummary: {
        studyPlanCompletionRate,
        studyMinutes: totalStudyMinutes,
        examAverage: averageExamScore,
        assignmentCompletion: assignmentCompletionRate,
      },
    };
  }

  // -------------------------------------------------------------
  // 2. COURSE PERFORMANCE BREAKDOWN FOR A STUDENT
  // -------------------------------------------------------------
  async getStudentCourseAnalytics(studentIdentifier: string, currentUser: any) {
    const student = await this.findStudentProfileWithUser(studentIdentifier, currentUser);
    await this.validateStudentScope(student, currentUser);

    const [enrollments, attempts, submissions, studyPlans, workReports] = await Promise.all([
      this.prisma.enrollment.findMany({
        where: { studentId: student.id },
        include: {
          class: {
            include: {
              classTeachers: {
                include: { course: true },
              },
            },
          },
        },
      }),
      this.prisma.examAttempt.findMany({
        where: {
          studentId: student.id,
          status: { in: [ExamAttemptStatus.SUBMITTED, ExamAttemptStatus.AUTO_SUBMITTED, ExamAttemptStatus.GRADED] },
        },
        include: {
          exam: { include: { course: true } },
        },
      }),
      this.prisma.assignmentSubmission.findMany({
        where: { studentId: student.id },
        include: {
          assignment: { include: { course: true } },
        },
      }),
      this.prisma.studyPlan.findMany({
        where: { studentId: student.id },
        include: {
          items: { include: { course: true } },
        },
      }),
      this.prisma.workReport.findMany({
        where: { studentId: student.id },
        include: {
          studyPlanItem: { include: { course: true } },
        },
      }),
    ]);

    // Map unique courses
    const courseMap = new Map<string, { id: string; name: string; code: string }>();

    enrollments.forEach((e) => {
      e.class?.classTeachers?.forEach((ct) => {
        if (ct.course) courseMap.set(ct.course.id, { id: ct.course.id, name: ct.course.name, code: ct.course.code });
      });
    });
    attempts.forEach((a) => {
      if (a.exam?.course) courseMap.set(a.exam.course.id, { id: a.exam.course.id, name: a.exam.course.name, code: a.exam.course.code });
    });
    submissions.forEach((s) => {
      if (s.assignment?.course) courseMap.set(s.assignment.course.id, { id: s.assignment.course.id, name: s.assignment.course.name, code: s.assignment.course.code });
    });
    studyPlans.forEach((p) => {
      p.items?.forEach((i) => {
        if (i.course) courseMap.set(i.course.id, { id: i.course.id, name: i.course.name, code: i.course.code });
      });
    });

    const courses = Array.from(courseMap.values()).map((course) => {
      // Exams for this course
      const courseAttempts = attempts.filter((a) => a.exam?.courseId === course.id && a.score !== null);
      let examAverage: number | null = null;
      let examPassRate: number | null = null;
      if (courseAttempts.length > 0) {
        const avgScore = courseAttempts.reduce((s, a) => s + (a.score || 0), 0) / courseAttempts.length;
        examAverage = +avgScore.toFixed(2);
        const passCount = courseAttempts.filter((a) => (a.score || 0) >= (a.exam?.passingScore || 10)).length;
        examPassRate = +((passCount / courseAttempts.length) * 100).toFixed(1);
      }

      // Assignments for this course
      const courseSubs = submissions.filter((s) => s.assignment?.courseId === course.id);
      const scoredSubs = courseSubs.filter((s) => s.score !== null && s.score !== undefined);
      const assignmentAverage =
        scoredSubs.length > 0
          ? +(scoredSubs.reduce((sum, s) => sum + (s.score || 0), 0) / scoredSubs.length).toFixed(2)
          : null;

      // Study minutes for this course
      const courseWorkReports = workReports.filter(
        (r) => r.studyPlanItem?.courseId === course.id || r.activity?.includes(course.name),
      );
      const studyMinutes = courseWorkReports.reduce((sum, r) => sum + (r.durationMinutes || 0), 0);

      // Overall Composite (Normalized 0-100)
      let overallScore: number | null = null;
      if (examAverage !== null && assignmentAverage !== null) {
        overallScore = +((examAverage / 20) * 60 + (assignmentAverage / 20) * 40).toFixed(1);
      } else if (examAverage !== null) {
        overallScore = +((examAverage / 20) * 100).toFixed(1);
      } else if (assignmentAverage !== null) {
        overallScore = +((assignmentAverage / 20) * 100).toFixed(1);
      }

      return {
        courseId: course.id,
        courseTitle: course.name,
        courseCode: course.code,
        examCount: courseAttempts.length,
        examAverage,
        examPassRate,
        assignmentCount: courseSubs.length,
        assignmentAverage,
        assignmentCompletionRate: courseSubs.length > 0 ? 100 : 0,
        studyMinutes,
        overallPerformance: overallScore,
        trend: 'NO_DATA' as const,
      };
    });

    return courses;
  }

  // -------------------------------------------------------------
  // 3. STUDENT PERFORMANCE TRENDS (7d, 30d, 90d)
  // -------------------------------------------------------------
  async getStudentTrends(studentIdentifier: string, days: number = 30, currentUser: any) {
    const student = await this.findStudentProfileWithUser(studentIdentifier, currentUser);
    await this.validateStudentScope(student, currentUser);

    const safeDays = [7, 30, 90].includes(Number(days)) ? Number(days) : 30;
    const startDate = new Date(Date.now() - safeDays * 86400000);

    const [attempts, workReports] = await Promise.all([
      this.prisma.examAttempt.findMany({
        where: {
          studentId: student.id,
          createdAt: { gte: startDate },
          status: { in: [ExamAttemptStatus.SUBMITTED, ExamAttemptStatus.AUTO_SUBMITTED, ExamAttemptStatus.GRADED] },
        },
        orderBy: { createdAt: 'asc' },
      }),
      this.prisma.workReport.findMany({
        where: {
          studentId: student.id,
          reportDate: { gte: startDate },
        },
        orderBy: { reportDate: 'asc' },
      }),
    ]);

    // Segment into 4 time checkpoints
    const stepMs = (safeDays * 86400000) / 4;
    const checkpoints: Array<{
      date: string;
      examAverage: number | null;
      studyMinutes: number;
    }> = [];

    for (let i = 0; i < 4; i++) {
      const segStart = new Date(startDate.getTime() + i * stepMs);
      const segEnd = new Date(startDate.getTime() + (i + 1) * stepMs);

      const segAttempts = attempts.filter((a) => {
        const d = new Date(a.createdAt);
        return d >= segStart && d < segEnd && a.score !== null;
      });

      const segReports = workReports.filter((r) => {
        const d = new Date(r.reportDate);
        return d >= segStart && d < segEnd;
      });

      const avg =
        segAttempts.length > 0
          ? +(segAttempts.reduce((s, a) => s + (a.score || 0), 0) / segAttempts.length).toFixed(2)
          : null;
      const mins = segReports.reduce((s, r) => s + (r.durationMinutes || 0), 0);

      checkpoints.push({
        date: segEnd.toISOString().slice(0, 10),
        examAverage: avg,
        studyMinutes: mins,
      });
    }

    return {
      studentId: student.id,
      days: safeDays,
      timeline: checkpoints,
    };
  }

  // -------------------------------------------------------------
  // 4. EXAM ANALYTICS & QUESTION BREAKDOWN
  // -------------------------------------------------------------
  async getExamAnalytics(examId: string, currentUser: any) {
    if (!currentUser) {
      throw new ForbiddenException('دسترسی غیرمجاز است');
    }

    // Students are not permitted to see aggregate exam analytics or question stats
    if (currentUser.role === Role.STUDENT) {
      throw new ForbiddenException('دانش‌آموز مجاز به مشاهده تحلیل‌های تجمیعی آزمون نیست');
    }

    const exam = await this.prisma.exam.findUnique({
      where: { id: examId },
      include: {
        class: {
          include: {
            enrollments: { select: { studentId: true } },
            classTeachers: { select: { teacherId: true } },
          },
        },
        attempts: {
          include: {
            answers: true,
          },
        },
        examQuestions: {
          include: {
            question: { select: { id: true, title: true, type: true, difficulty: true } },
            studentAnswers: true,
          },
          orderBy: { orderIndex: 'asc' },
        },
      },
    });

    if (!exam) {
      throw new NotFoundException('آزمون مورد نظر یافت نشد');
    }

    // Enforce Scope
    if (currentUser.role !== Role.SUPER_ADMIN) {
      if (exam.schoolId !== currentUser.schoolId) {
        throw new ForbiddenException('دسترسی غیرمجاز به آزمون مدرسه دیگر');
      }

      if (currentUser.role === Role.TEACHER) {
        const teacherProfileId = currentUser.teacherProfile?.id;
        const isExamTeacher = exam.teacherId === teacherProfileId;
        const isClassTeacher =
          exam.class.teacherId === teacherProfileId ||
          exam.class.classTeachers.some((ct) => ct.teacherId === teacherProfileId);

        if (!isExamTeacher && !isClassTeacher) {
          throw new ForbiddenException('شما مدرس این آزمون یا کلاس مربوطه نیستید');
        }
      }
    }

    const totalAssigned = exam.class.enrollments.length;
    const attempts = exam.attempts;
    const started = attempts.length;
    const submitted = attempts.filter(
      (a) => a.status === 'SUBMITTED' || a.status === 'AUTO_SUBMITTED' || a.status === 'GRADED',
    ).length;
    const autoSubmitted = attempts.filter((a) => a.status === 'AUTO_SUBMITTED').length;
    const missed = Math.max(0, totalAssigned - started);

    const scoredAttempts = attempts.filter((a) => a.score !== null && a.score !== undefined);
    const scores = scoredAttempts.map((a) => a.score || 0);

    const averageScore = scores.length > 0 ? +(scores.reduce((s, v) => s + v, 0) / scores.length).toFixed(2) : null;
    const highestScore = scores.length > 0 ? Math.max(...scores) : null;
    const lowestScore = scores.length > 0 ? Math.min(...scores) : null;

    const passCount = scoredAttempts.filter(
      (a) => a.isPassed === true || (a.score || 0) >= (exam.passingScore || 10),
    ).length;
    const failCount = scoredAttempts.length - passCount;
    const passRate = scoredAttempts.length > 0 ? +((passCount / scoredAttempts.length) * 100).toFixed(1) : null;

    // Question-level Analytics
    const questionsAnalytics = exam.examQuestions.map((eq) => {
      const answers = eq.studentAnswers || [];
      const numberOfAttempts = answers.length;
      const correctCount = answers.filter((ans) => ans.isCorrect === true).length;
      const incorrectCount = answers.filter((ans) => ans.isCorrect === false).length;
      const correctRate = numberOfAttempts > 0 ? +((correctCount / numberOfAttempts) * 100).toFixed(1) : null;
      const avgScore =
        numberOfAttempts > 0
          ? +(answers.reduce((s, a) => s + (a.score || 0), 0) / numberOfAttempts).toFixed(2)
          : null;

      return {
        examQuestionId: eq.id,
        orderIndex: eq.orderIndex,
        maxScore: eq.score,
        title: eq.question?.title || `سوال ${eq.orderIndex + 1}`,
        type: eq.question?.type,
        difficulty: eq.question?.difficulty,
        numberOfAttempts,
        correctCount,
        incorrectCount,
        correctRate,
        averageScore: avgScore,
      };
    });

    return {
      examId: exam.id,
      title: exam.title,
      totalScore: exam.totalScore,
      passingScore: exam.passingScore,
      durationMinutes: exam.durationMinutes,
      totalAssigned,
      started,
      submitted,
      autoSubmitted,
      missed,
      averageScore,
      highestScore,
      lowestScore,
      passCount,
      failCount,
      passRate,
      questionsAnalytics,
    };
  }

  // -------------------------------------------------------------
  // 5. ASSIGNMENT ANALYTICS
  // -------------------------------------------------------------
  async getAssignmentAnalytics(assignmentId: string, currentUser: any) {
    if (!currentUser) {
      throw new ForbiddenException('دسترسی غیرمجاز است');
    }

    if (currentUser.role === Role.STUDENT) {
      throw new ForbiddenException('دانش‌آموز مجاز به مشاهده تحلیل تجمیعی تکلیف نیست');
    }

    const assignment = await this.prisma.assignment.findUnique({
      where: { id: assignmentId },
      include: {
        class: {
          include: {
            enrollments: { select: { studentId: true } },
            classTeachers: { select: { teacherId: true } },
          },
        },
        submissions: true,
      },
    });

    if (!assignment) {
      throw new NotFoundException('تکلیف مورد نظر یافت نشد');
    }

    if (currentUser.role !== Role.SUPER_ADMIN) {
      if (assignment.class.schoolId !== currentUser.schoolId) {
        throw new ForbiddenException('دسترسی غیرمجاز به تکلیف مدرسه دیگر');
      }

      if (currentUser.role === Role.TEACHER) {
        const teacherProfileId = currentUser.teacherProfile?.id;
        const isAssignmentTeacher = assignment.teacherId === teacherProfileId;
        const isClassTeacher =
          assignment.class.teacherId === teacherProfileId ||
          assignment.class.classTeachers.some((ct) => ct.teacherId === teacherProfileId);

        if (!isAssignmentTeacher && !isClassTeacher) {
          throw new ForbiddenException('شما مدرس این تکلیف یا کلاس مربوطه نیستید');
        }
      }
    }

    const assignedCount = assignment.class.enrollments.length;
    const submittedCount = assignment.submissions.length;
    const pendingCount = Math.max(0, assignedCount - submittedCount);
    const lateCount = assignment.submissions.filter((s) => s.status === 'LATE').length;

    const scored = assignment.submissions.filter((s) => s.score !== null && s.score !== undefined);
    const averageScore =
      scored.length > 0 ? +(scored.reduce((s, v) => s + (v.score || 0), 0) / scored.length).toFixed(2) : null;
    const completionRate = assignedCount > 0 ? +((submittedCount / assignedCount) * 100).toFixed(1) : 0;

    return {
      assignmentId: assignment.id,
      title: assignment.title,
      dueDate: assignment.dueDate,
      assignedCount,
      submittedCount,
      pendingCount,
      lateCount,
      averageScore,
      completionRate,
    };
  }

  // -------------------------------------------------------------
  // 6. CLASS ANALYTICS (Single Class & School Classes List)
  // -------------------------------------------------------------
  async getClassAnalytics(classId: string, currentUser: any) {
    if (!currentUser) throw new ForbiddenException('دسترسی غیرمجاز');

    const classObj = await this.prisma.class.findUnique({
      where: { id: classId },
      include: {
        school: { select: { id: true, name: true } },
        teacher: { include: { user: { select: SAFE_USER_SELECT } } },
        classTeachers: { include: { teacher: { include: { user: { select: SAFE_USER_SELECT } } } } },
        enrollments: { select: { studentId: true } },
        exams: {
          include: {
            attempts: { select: { score: true, isPassed: true, status: true } },
          },
        },
        assignments: {
          include: {
            submissions: { select: { score: true, status: true } },
          },
        },
      },
    });

    if (!classObj) throw new NotFoundException('کلاس مورد نظر یافت نشد');

    if (currentUser.role !== Role.SUPER_ADMIN) {
      if (classObj.schoolId !== currentUser.schoolId) {
        throw new ForbiddenException('دسترسی غیرمجاز به کلاس مدرسه دیگر');
      }

      if (currentUser.role === Role.TEACHER) {
        const teacherProfileId = currentUser.teacherProfile?.id;
        const teaches =
          classObj.teacherId === teacherProfileId ||
          classObj.classTeachers.some((ct) => ct.teacherId === teacherProfileId);
        if (!teaches) throw new ForbiddenException('شما مدرس این کلاس نیستید');
      }
    }

    const studentCount = classObj.enrollments.length;
    const examCount = classObj.exams.length;

    // Exam calculations
    const allAttempts = classObj.exams.flatMap((e) => e.attempts).filter((a) => a.score !== null);
    let examAverage: number | null = null;
    let examPassRate: number | null = null;
    if (allAttempts.length > 0) {
      examAverage = +(allAttempts.reduce((s, a) => s + (a.score || 0), 0) / allAttempts.length).toFixed(2);
      const passed = allAttempts.filter((a) => a.isPassed === true || (a.score || 0) >= 10).length;
      examPassRate = +((passed / allAttempts.length) * 100).toFixed(1);
    }

    // Assignment calculations
    const assignmentCount = classObj.assignments.length;
    const allSubmissions = classObj.assignments.flatMap((a) => a.submissions);
    const expectedSubmissions = studentCount * assignmentCount;
    const submissionRate = expectedSubmissions > 0 ? +((allSubmissions.length / expectedSubmissions) * 100).toFixed(1) : 0;
    const scoredSubs = allSubmissions.filter((s) => s.score !== null);
    const assignmentAverage =
      scoredSubs.length > 0 ? +(scoredSubs.reduce((s, sub) => s + (sub.score || 0), 0) / scoredSubs.length).toFixed(2) : null;

    // Study minutes of class students
    const studentIds = classObj.enrollments.map((e) => e.studentId);
    const [reports, studyPlans] = await Promise.all([
      this.prisma.workReport.findMany({
        where: { studentId: { in: studentIds } },
        select: { durationMinutes: true },
      }),
      this.prisma.studyPlan.findMany({
        where: { studentId: { in: studentIds } },
        include: { items: { select: { isCompleted: true, status: true } } },
      }),
    ]);

    const totalMinutes = reports.reduce((s, r) => s + (r.durationMinutes || 0), 0);
    const averageStudyMinutes = studentCount > 0 ? Math.round(totalMinutes / studentCount) : 0;

    const allItems = studyPlans.flatMap((p) => p.items);
    const completedItems = allItems.filter((i) => i.isCompleted || i.status === 'COMPLETED').length;
    const studyPlanCompletionRate = allItems.length > 0 ? +((completedItems / allItems.length) * 100).toFixed(1) : 0;

    return {
      classId: classObj.id,
      className: classObj.name,
      gradeLevel: classObj.gradeLevel,
      academicYear: classObj.academicYear,
      teacherName: classObj.teacher ? `${classObj.teacher.user.firstName} ${classObj.teacher.user.lastName}` : null,
      studentCount,
      examCount,
      examAverage,
      examPassRate,
      assignmentCount,
      submissionRate,
      assignmentAverage,
      studyPlanCompletionRate,
      averageStudyMinutes,
    };
  }

  async getClassesAnalyticsList(query: any, currentUser: any) {
    if (!currentUser) throw new ForbiddenException('دسترسی غیرمجاز');

    const effectiveSchoolId = currentUser.role === Role.SUPER_ADMIN ? query.schoolId : currentUser.schoolId;
    if (!effectiveSchoolId && currentUser.role !== Role.SUPER_ADMIN) {
      return paginateResponse([], 0, 1, 10, false);
    }

    const { isPaginated, page, limit, skip } = parsePagination(query);
    const where: any = {};
    if (effectiveSchoolId) where.schoolId = effectiveSchoolId;

    if (currentUser.role === Role.TEACHER) {
      const teacherProfileId = currentUser.teacherProfile?.id;
      where.OR = [
        { teacherId: teacherProfileId },
        { classTeachers: { some: { teacherId: teacherProfileId } } },
      ];
    }

    const [total, classes] = await Promise.all([
      isPaginated ? this.prisma.class.count({ where }) : Promise.resolve(0),
      this.prisma.class.findMany({
        where,
        select: { id: true },
        skip: isPaginated ? skip : undefined,
        take: isPaginated ? limit : undefined,
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    const items = await Promise.all(classes.map((c) => this.getClassAnalytics(c.id, currentUser)));
    return paginateResponse(items, total || items.length, page, limit, isPaginated);
  }

  // -------------------------------------------------------------
  // 7. COURSE ANALYTICS (Single Course & School Courses List)
  // -------------------------------------------------------------
  async getCourseAnalytics(courseId: string, currentUser: any) {
    if (!currentUser) throw new ForbiddenException('دسترسی غیرمجاز');

    const course = await this.prisma.course.findUnique({
      where: { id: courseId },
      include: {
        exams: {
          include: {
            attempts: { select: { score: true, isPassed: true } },
          },
        },
        assignments: {
          include: {
            submissions: { select: { score: true } },
            class: { include: { enrollments: { select: { studentId: true } } } },
          },
        },
        classTeachers: {
          include: {
            class: { include: { enrollments: { select: { studentId: true } } } },
          },
        },
      },
    });

    if (!course) throw new NotFoundException('درس مورد نظر یافت نشد');

    if (currentUser.role !== Role.SUPER_ADMIN && course.schoolId !== currentUser.schoolId) {
      throw new ForbiddenException('دسترسی غیرمجاز به درس مدرسه دیگر');
    }

    if (currentUser.role === Role.TEACHER) {
      const teacherProfileId = currentUser.teacherProfile?.id;
      const isTeacherOfCourse =
        course.classTeachers.some((ct) => ct.teacherId === teacherProfileId) ||
        course.assignments.some((a) => a.teacherId === teacherProfileId) ||
        course.exams.some((e) => e.teacherId === teacherProfileId);

      if (!isTeacherOfCourse) {
        throw new ForbiddenException('شما مدرس این درس نیستید');
      }
    }

    // Unique students enrolled in this course
    const studentSet = new Set<string>();
    course.classTeachers.forEach((ct) => {
      ct.class.enrollments.forEach((e) => studentSet.add(e.studentId));
    });
    const studentCount = studentSet.size;

    // Exam metrics
    const allAttempts = course.exams.flatMap((e) => e.attempts).filter((a) => a.score !== null);
    let averageScore: number | null = null;
    let passRate: number | null = null;
    if (allAttempts.length > 0) {
      averageScore = +(allAttempts.reduce((s, a) => s + (a.score || 0), 0) / allAttempts.length).toFixed(2);
      const passed = allAttempts.filter((a) => a.isPassed === true || (a.score || 0) >= 10).length;
      passRate = +((passed / allAttempts.length) * 100).toFixed(1);
    }

    // Assignment metrics
    const allSubmissions = course.assignments.flatMap((a) => a.submissions);
    const scoredSubs = allSubmissions.filter((s) => s.score !== null);
    const assignmentAverage =
      scoredSubs.length > 0 ? +(scoredSubs.reduce((s, sub) => s + (sub.score || 0), 0) / scoredSubs.length).toFixed(2) : null;

    // Study minutes
    const studyPlanItems = await this.prisma.studyPlanItem.findMany({
      where: { courseId: course.id },
      include: { workReports: { select: { durationMinutes: true } } },
    });
    const studyMinutes = studyPlanItems.flatMap((i) => i.workReports).reduce((s, r) => s + (r.durationMinutes || 0), 0);

    return {
      courseId: course.id,
      courseName: course.name,
      courseCode: course.code,
      studentCount,
      examCount: course.exams.length,
      averageScore,
      passRate,
      assignmentCompletionRate: allSubmissions.length > 0 ? 100 : 0,
      assignmentAverage,
      studyMinutes,
    };
  }

  async getCoursesAnalyticsList(query: any, currentUser: any) {
    if (!currentUser) throw new ForbiddenException('دسترسی غیرمجاز');

    const effectiveSchoolId = currentUser.role === Role.SUPER_ADMIN ? query.schoolId : currentUser.schoolId;
    if (!effectiveSchoolId && currentUser.role !== Role.SUPER_ADMIN) {
      return paginateResponse([], 0, 1, 10, false);
    }

    const { isPaginated, page, limit, skip } = parsePagination(query);
    const where: any = {};
    if (effectiveSchoolId) where.schoolId = effectiveSchoolId;

    if (currentUser.role === Role.TEACHER) {
      const teacherProfileId = currentUser.teacherProfile?.id;
      where.OR = [
        { classTeachers: { some: { teacherId: teacherProfileId } } },
        { assignments: { some: { teacherId: teacherProfileId } } },
        { exams: { some: { teacherId: teacherProfileId } } },
      ];
    }

    const [total, courses] = await Promise.all([
      isPaginated ? this.prisma.course.count({ where }) : Promise.resolve(0),
      this.prisma.course.findMany({
        where,
        select: { id: true },
        skip: isPaginated ? skip : undefined,
        take: isPaginated ? limit : undefined,
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    const items = await Promise.all(courses.map((c) => this.getCourseAnalytics(c.id, currentUser)));
    return paginateResponse(items, total || courses.length, page, limit, isPaginated);
  }

  // -------------------------------------------------------------
  // 8. COUNSELOR ANALYTICS (Overview KPIs & Student Cards)
  // -------------------------------------------------------------
  async getCounselorOverview(currentUser: any) {
    if (!currentUser) throw new ForbiddenException('دسترسی غیرمجاز');

    let studentFilter: any = {};

    if (currentUser.role === Role.COUNSELOR) {
      const counselorProfileId = currentUser.counselorProfile?.id;
      if (!counselorProfileId) throw new ForbiddenException('پروفایل مشاوره یافت نشد');
      studentFilter = {
        counselorId: counselorProfileId,
        ...(currentUser.schoolId ? { schoolId: currentUser.schoolId } : {}),
      };
    } else if (currentUser.role === Role.SCHOOL_ADMIN || currentUser.role === Role.VICE_PRINCIPAL) {
      if (!currentUser.schoolId) throw new ForbiddenException('مدرسه کاربر مشخص نیست');
      studentFilter = { schoolId: currentUser.schoolId };
    } else if (currentUser.role === Role.SUPER_ADMIN) {
      studentFilter = {};
    } else {
      throw new ForbiddenException('دسترسی غیرمجاز به تحلیل‌های مشاور');
    }

    const students = await this.prisma.studentProfile.findMany({
      where: studentFilter,
      include: {
        user: { select: SAFE_USER_SELECT },
        studyPlans: {
          include: {
            items: { select: { isCompleted: true, status: true } },
          },
        },
        workReports: { select: { durationMinutes: true } },
        examAttempts: {
          where: { status: { in: ['SUBMITTED', 'AUTO_SUBMITTED', 'GRADED'] } },
          select: { score: true, isPassed: true },
        },
        submissions: { select: { score: true } },
        enrollments: {
          include: {
            class: { include: { assignments: { select: { id: true } } } },
          },
        },
      },
    });

    const myStudentsCount = students.length;

    // Plans
    const allPlans = students.flatMap((s) => s.studyPlans);
    const activePlansCount = allPlans.filter((p) => p.status === StudyPlanStatus.ACTIVE).length;
    const completedPlansCount = allPlans.filter((p) => p.status === StudyPlanStatus.COMPLETED).length;

    // Aggregated exam scores
    const allAttempts = students.flatMap((s) => s.examAttempts).filter((a) => a.score !== null);
    const averageExamScore =
      allAttempts.length > 0
        ? +(allAttempts.reduce((s, a) => s + (a.score || 0), 0) / allAttempts.length).toFixed(2)
        : null;
    const passCount = allAttempts.filter((a) => a.isPassed === true || (a.score || 0) >= 10).length;
    const examPassRate = allAttempts.length > 0 ? +((passCount / allAttempts.length) * 100).toFixed(1) : null;

    // Study plan completion
    const allItems = allPlans.flatMap((p) => p.items);
    const completedItems = allItems.filter((i) => i.isCompleted || i.status === 'COMPLETED').length;
    const studyPlanCompletion =
      allItems.length > 0 ? +((completedItems / allItems.length) * 100).toFixed(1) : 0;

    // Study minutes
    const totalMinutes = students.flatMap((s) => s.workReports).reduce((sum, r) => sum + (r.durationMinutes || 0), 0);
    const averageStudyMinutes = myStudentsCount > 0 ? Math.round(totalMinutes / myStudentsCount) : 0;

    // Assignment completion
    const totalAssigned = students.reduce((sum, s) => {
      const classAssignments = s.enrollments.flatMap((e) => e.class.assignments);
      return sum + classAssignments.length;
    }, 0);
    const totalSubmitted = students.reduce((sum, s) => sum + s.submissions.length, 0);
    const assignmentCompletion =
      totalAssigned > 0 ? +((totalSubmitted / totalAssigned) * 100).toFixed(1) : 0;

    // Compute needs attention count
    let needsAttentionCount = 0;
    for (const student of students) {
      const items = student.studyPlans.flatMap((p) => p.items);
      const missed = items.filter((i) => i.status === 'MISSED').length;
      const compRate =
        items.length > 0 ? (items.filter((i) => i.isCompleted).length / items.length) * 100 : 100;
      if (missed >= 2 || compRate < 50) {
        needsAttentionCount++;
      }
    }

    return {
      overview: {
        myStudentsCount,
        activePlansCount,
        needsAttentionCount,
        completedPlansCount,
        averageExamScore,
        examPassRate,
        assignmentCompletion,
        studyPlanCompletion,
        averageStudyMinutes,
      },
    };
  }

  async getCounselorStudentsList(query: any, currentUser: any) {
    if (!currentUser) throw new ForbiddenException('دسترسی غیرمجاز');

    let studentFilter: any = {};

    if (currentUser.role === Role.COUNSELOR) {
      const counselorProfileId = currentUser.counselorProfile?.id;
      if (!counselorProfileId) throw new ForbiddenException('پروفایل مشاوره یافت نشد');
      studentFilter = {
        counselorId: counselorProfileId,
        ...(currentUser.schoolId ? { schoolId: currentUser.schoolId } : {}),
      };
    } else if (currentUser.role === Role.SCHOOL_ADMIN || currentUser.role === Role.VICE_PRINCIPAL) {
      if (!currentUser.schoolId) throw new ForbiddenException('مدرسه کاربر مشخص نیست');
      studentFilter = { schoolId: currentUser.schoolId };
    } else if (currentUser.role === Role.SUPER_ADMIN) {
      if (query.schoolId) studentFilter.schoolId = query.schoolId;
    } else {
      throw new ForbiddenException('دسترسی غیرمجاز به لیست دانش‌آموزان مشاور');
    }

    const { isPaginated, page, limit, skip } = parsePagination(query);

    const [total, students] = await Promise.all([
      isPaginated ? this.prisma.studentProfile.count({ where: studentFilter }) : Promise.resolve(0),
      this.prisma.studentProfile.findMany({
        where: studentFilter,
        select: { id: true },
        skip: isPaginated ? skip : undefined,
        take: isPaginated ? limit : undefined,
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    const items = await Promise.all(
      students.map((s) => this.getStudentAnalytics(s.id, currentUser)),
    );

    return paginateResponse(items, total || items.length, page, limit, isPaginated);
  }

  // -------------------------------------------------------------
  // 9. SCHOOL OVERVIEW ANALYTICS
  // -------------------------------------------------------------
  async getSchoolOverview(currentUser: any) {
    if (!currentUser) throw new ForbiddenException('دسترسی غیرمجاز');

    let schoolId = currentUser.schoolId;
    if (currentUser.role === Role.SUPER_ADMIN && !schoolId) {
      const firstSchool = await this.prisma.school.findFirst();
      schoolId = firstSchool?.id;
    }

    if (!schoolId) {
      throw new BadRequestException('مدرسه مورد نظر مشخص نیست');
    }

    const [school, studentsCount, teachersCount, classesCount, exams, assignments, workReports] =
      await Promise.all([
        this.prisma.school.findUnique({ where: { id: schoolId } }),
        this.prisma.user.count({ where: { schoolId, role: Role.STUDENT, isActive: true } }),
        this.prisma.user.count({ where: { schoolId, role: Role.TEACHER, isActive: true } }),
        this.prisma.class.count({ where: { schoolId } }),
        this.prisma.exam.findMany({
          where: { schoolId },
          include: {
            attempts: { select: { score: true, isPassed: true } },
          },
        }),
        this.prisma.assignment.findMany({
          where: { class: { schoolId } },
          include: {
            submissions: { select: { score: true } },
            class: { include: { enrollments: { select: { studentId: true } } } },
          },
        }),
        this.prisma.workReport.findMany({
          where: { schoolId },
          select: { durationMinutes: true },
        }),
      ]);

    if (!school) throw new NotFoundException('مدرسه یافت نشد');

    // Exam Metrics
    const allAttempts = exams.flatMap((e) => e.attempts).filter((a) => a.score !== null);
    let averageExamScore: number | null = null;
    let examPassRate: number | null = null;
    if (allAttempts.length > 0) {
      averageExamScore = +(allAttempts.reduce((s, a) => s + (a.score || 0), 0) / allAttempts.length).toFixed(2);
      const passed = allAttempts.filter((a) => a.isPassed === true || (a.score || 0) >= 10).length;
      examPassRate = +((passed / allAttempts.length) * 100).toFixed(1);
    }

    // Assignment Metrics
    const totalSubmissions = assignments.flatMap((a) => a.submissions);
    const expectedSubmissions = assignments.reduce((sum, a) => sum + a.class.enrollments.length, 0);
    const assignmentCompletionRate =
      expectedSubmissions > 0 ? +((totalSubmissions.length / expectedSubmissions) * 100).toFixed(1) : 0;

    // Study minutes
    const totalMinutes = workReports.reduce((s, r) => s + (r.durationMinutes || 0), 0);
    const averageStudyMinutes = studentsCount > 0 ? Math.round(totalMinutes / studentsCount) : 0;

    return {
      schoolId: school.id,
      schoolName: school.name,
      schoolCode: school.code,
      totalStudents: studentsCount,
      totalTeachers: teachersCount,
      totalClasses: classesCount,
      averageExamScore,
      examPassRate,
      assignmentCompletionRate,
      averageStudyMinutes,
    };
  }

  // -------------------------------------------------------------
  // 10. SUPER ADMIN SYSTEM ANALYTICS
  // -------------------------------------------------------------
  async getSystemOverview(currentUser: any) {
    if (!currentUser || currentUser.role !== Role.SUPER_ADMIN) {
      throw new ForbiddenException('فقط مدیر کل سامانه مجاز به مشاهده تحلیل‌های کل سیستم است');
    }

    const [schools, students, teachers, classes, exams, assignments] = await Promise.all([
      this.prisma.school.findMany({
        select: { id: true, name: true, code: true, isActive: true },
      }),
      this.prisma.user.count({ where: { role: Role.STUDENT, isActive: true } }),
      this.prisma.user.count({ where: { role: Role.TEACHER, isActive: true } }),
      this.prisma.class.count(),
      this.prisma.exam.findMany({
        select: {
          attempts: { select: { score: true, isPassed: true } },
        },
      }),
      this.prisma.assignment.findMany({
        select: {
          submissions: { select: { score: true } },
          class: { include: { enrollments: { select: { studentId: true } } } },
        },
      }),
    ]);

    const allAttempts = exams.flatMap((e) => e.attempts).filter((a) => a.score !== null);
    let averageExamScore: number | null = null;
    let overallPassRate: number | null = null;
    if (allAttempts.length > 0) {
      averageExamScore = +(allAttempts.reduce((s, a) => s + (a.score || 0), 0) / allAttempts.length).toFixed(2);
      const passed = allAttempts.filter((a) => a.isPassed === true || (a.score || 0) >= 10).length;
      overallPassRate = +((passed / allAttempts.length) * 100).toFixed(1);
    }

    const totalSubmissions = assignments.flatMap((a) => a.submissions);
    const expectedSubmissions = assignments.reduce((sum, a) => sum + a.class.enrollments.length, 0);
    const assignmentCompletionRate =
      expectedSubmissions > 0 ? +((totalSubmissions.length / expectedSubmissions) * 100).toFixed(1) : 0;

    return {
      totalSchools: schools.length,
      activeSchools: schools.filter((s) => s.isActive).length,
      totalStudents: students,
      totalTeachers: teachers,
      totalClasses: classes,
      totalExams: exams.length,
      totalAssignments: assignments.length,
      averageExamScore,
      overallPassRate,
      assignmentCompletionRate,
    };
  }
}

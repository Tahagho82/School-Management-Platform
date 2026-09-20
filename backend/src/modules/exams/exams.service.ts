import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { CreateQuestionDto } from './dto/create-question.dto';
import { UpdateQuestionDto } from './dto/update-question.dto';
import { CreateExamDto } from './dto/create-exam.dto';
import { UpdateExamDto } from './dto/update-exam.dto';
import { AddQuestionsToExamDto } from './dto/add-questions-to-exam.dto';
import { SubmitAnswerDto } from './dto/submit-answer.dto';
import { GradeAttemptDto } from './dto/grade-attempt.dto';
import {
  ExamStatus,
  ExamAttemptStatus,
  ExamAssignmentStatus,
  ExamResultStatus,
  QuestionType,
  Role,
  MediaAttachmentPurpose,
  AuditAction,
  AuditResource,
} from '@prisma/client';
import { AuditLogService } from '../audit-logs/audit-logs.service';
import { parsePagination, paginateResponse } from '../../common/utils/pagination.util';
import { SAFE_USER_SELECT } from '../../common/utils/user-select.util';

@Injectable()
export class ExamsService {
  constructor(
    private prisma: PrismaService,
    private auditLogService: AuditLogService,
  ) {}

  // ==========================================
  // 1. QUESTION BANK (بانک سوالات)
  // ==========================================

  async createQuestion(dto: CreateQuestionDto, currentUser: any) {
    const schoolId = currentUser.schoolId || dto.schoolId;
    if (!schoolId) {
      throw new BadRequestException('شناسه مدرسه الزامی است');
    }

    const question = await this.prisma.question.create({
      data: {
        schoolId,
        courseId: dto.courseId || null,
        creatorId: currentUser.id,
        title: dto.title,
        content: dto.content,
        type: dto.type,
        difficulty: dto.difficulty || 'MEDIUM',
        defaultScore: dto.defaultScore ?? 1.0,
        explanation: dto.explanation || null,
        tags: dto.tags || [],
        options: dto.options?.length
          ? {
              create: dto.options.map((opt, idx) => ({
                text: opt.text,
                isCorrect: opt.isCorrect,
                orderIndex: opt.orderIndex ?? idx,
                explanation: opt.explanation || null,
              })),
            }
          : undefined,
      },
      include: {
        options: { orderBy: { orderIndex: 'asc' } },
        course: true,
      },
    });

    // Attach question-level media
    if (dto.media?.length) {
      for (let i = 0; i < dto.media.length; i++) {
        const m = dto.media[i];
        await this.prisma.mediaAttachment.create({
          data: {
            mediaId: m.mediaId,
            purpose:
              (m.purpose as MediaAttachmentPurpose) ||
              MediaAttachmentPurpose.QUESTION_BODY,
            order: m.order ?? i,
            questionId: question.id,
          },
        });
      }
    }

    // Attach option-level media
    if (dto.options?.length) {
      for (let i = 0; i < dto.options.length; i++) {
        const optDto = dto.options[i];
        if (optDto.mediaId) {
          const createdOpt = question.options[i];
          if (createdOpt) {
            await this.prisma.mediaAttachment.create({
              data: {
                mediaId: optDto.mediaId,
                purpose: MediaAttachmentPurpose.OPTION,
                order: 0,
                questionOptionId: createdOpt.id,
              },
            });
          }
        }
      }
    }

    await this.auditLogService.log({
      actorUserId: currentUser?.id || null,
      schoolId,
      action: AuditAction.CREATE,
      resource: AuditResource.QUESTION,
      resourceId: question.id,
      success: true,
      metadata: { title: question.title, type: question.type },
    });

    return this.findOneQuestion(question.id, currentUser);
  }

  async findAllQuestions(
    query: {
      courseId?: string;
      difficulty?: any;
      type?: any;
      search?: string;
      schoolId?: string;
      page?: number | string;
      limit?: number | string;
      sortBy?: string;
      sortOrder?: 'asc' | 'desc';
    },
    currentUser: any,
  ) {
    const where: any = { isActive: true };

    if (currentUser.role !== Role.SUPER_ADMIN) {
      where.schoolId = currentUser.schoolId;
    } else if (query.schoolId) {
      where.schoolId = query.schoolId;
    }

    if (query.courseId) where.courseId = query.courseId;
    if (query.difficulty) where.difficulty = query.difficulty;
    if (query.type) where.type = query.type;
    if (query.search) {
      where.OR = [
        { title: { contains: query.search, mode: 'insensitive' } },
        { content: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const { isPaginated, page, limit, skip } = parsePagination(query);

    let orderBy: any = { createdAt: 'desc' };
    if (query.sortBy) {
      const allowed = ['createdAt', 'title', 'difficulty', 'type', 'defaultScore'];
      if (allowed.includes(query.sortBy)) {
        orderBy = { [query.sortBy]: query.sortOrder === 'asc' ? 'asc' : 'desc' };
      }
    }

    const [total, questions] = await Promise.all([
      isPaginated ? this.prisma.question.count({ where }) : Promise.resolve(0),
      this.prisma.question.findMany({
        where,
        include: {
          options: {
            include: {
              mediaAttachments: {
                include: { media: true },
                orderBy: { order: 'asc' },
              },
            },
            orderBy: { orderIndex: 'asc' },
          },
          mediaAttachments: {
            include: { media: true },
            orderBy: { order: 'asc' },
          },
          course: true,
          creator: { select: { id: true, firstName: true, lastName: true } },
        },
        orderBy,
        skip: isPaginated ? skip : undefined,
        take: isPaginated ? limit : undefined,
      }),
    ]);

    return paginateResponse(questions, total || questions.length, page, limit, isPaginated);
  }

  async findOneQuestion(id: string, currentUser: any) {
    const question = await this.prisma.question.findUnique({
      where: { id },
      include: {
        options: {
          include: {
            mediaAttachments: {
              include: { media: true },
              orderBy: { order: 'asc' },
            },
          },
          orderBy: { orderIndex: 'asc' },
        },
        mediaAttachments: {
          include: { media: true },
          orderBy: { order: 'asc' },
        },
        course: true,
      },
    });
    if (!question) throw new NotFoundException('سوال مورد نظر یافت نشد');

    if (
      currentUser.role !== Role.SUPER_ADMIN &&
      question.schoolId !== currentUser.schoolId
    ) {
      throw new ForbiddenException('دسترسی به این سوال غیرمجاز است');
    }
    return question;
  }

  async updateQuestion(id: string, dto: UpdateQuestionDto, currentUser: any) {
    const question = await this.findOneQuestion(id, currentUser);

    // Update base fields
    await this.prisma.question.update({
      where: { id },
      data: {
        title: dto.title,
        content: dto.content,
        type: dto.type,
        difficulty: dto.difficulty,
        defaultScore: dto.defaultScore,
        explanation: dto.explanation,
        tags: dto.tags,
        courseId: dto.courseId,
      },
    });

    // Update question-level media if provided
    if (dto.media !== undefined) {
      await this.prisma.mediaAttachment.deleteMany({
        where: { questionId: id },
      });
      if (dto.media.length > 0) {
        for (let i = 0; i < dto.media.length; i++) {
          const m = dto.media[i];
          await this.prisma.mediaAttachment.create({
            data: {
              mediaId: m.mediaId,
              purpose:
                (m.purpose as MediaAttachmentPurpose) ||
                MediaAttachmentPurpose.QUESTION_BODY,
              order: m.order ?? i,
              questionId: id,
            },
          });
        }
      }
    }

    // If options are provided, replace them
    if (dto.options) {
      const existingOptIds = question.options.map((o) => o.id);
      if (existingOptIds.length > 0) {
        await this.prisma.mediaAttachment.deleteMany({
          where: { questionOptionId: { in: existingOptIds } },
        });
      }
      await this.prisma.questionOption.deleteMany({
        where: { questionId: id },
      });

      for (let idx = 0; idx < dto.options.length; idx++) {
        const opt = dto.options[idx];
        const createdOpt = await this.prisma.questionOption.create({
          data: {
            questionId: id,
            text: opt.text,
            isCorrect: opt.isCorrect,
            orderIndex: opt.orderIndex ?? idx,
            explanation: opt.explanation || null,
          },
        });
        if (opt.mediaId) {
          await this.prisma.mediaAttachment.create({
            data: {
              mediaId: opt.mediaId,
              purpose: MediaAttachmentPurpose.OPTION,
              order: 0,
              questionOptionId: createdOpt.id,
            },
          });
        }
      }
    }

    await this.auditLogService.log({
      actorUserId: currentUser?.id || null,
      schoolId: question.schoolId,
      action: AuditAction.UPDATE,
      resource: AuditResource.QUESTION,
      resourceId: id,
      success: true,
      metadata: { title: dto.title || question.title, updatedFields: Object.keys(dto) },
    });

    return this.findOneQuestion(id, currentUser);
  }

  async deleteQuestion(id: string, currentUser: any) {
    const question = await this.findOneQuestion(id, currentUser);

    const examQuestionsCount = await this.prisma.examQuestion.count({
      where: { questionId: id },
    });

    if (examQuestionsCount > 0) {
      const updated = await this.prisma.question.update({
        where: { id },
        data: { isActive: false },
      });

      await this.auditLogService.log({
        actorUserId: currentUser?.id || null,
        schoolId: question.schoolId,
        action: AuditAction.DEACTIVATE,
        resource: AuditResource.QUESTION,
        resourceId: id,
        success: true,
        metadata: { title: question.title, reason: 'referenced_in_exam_questions' },
      });

      return {
        message: 'سوال به دلیل استفاده در آزمون‌ها غیرفعال شد',
        deactivated: true,
        question: updated,
      };
    } else {
      await this.prisma.$transaction(async (tx) => {
        const options = await tx.questionOption.findMany({
          where: { questionId: id },
          select: { id: true },
        });
        const optIds = options.map((o) => o.id);
        if (optIds.length > 0) {
          await tx.mediaAttachment.deleteMany({
            where: { questionOptionId: { in: optIds } },
          });
        }
        await tx.mediaAttachment.deleteMany({ where: { questionId: id } });
        await tx.questionOption.deleteMany({ where: { questionId: id } });
        await tx.question.delete({ where: { id } });
      });

      await this.auditLogService.log({
        actorUserId: currentUser?.id || null,
        schoolId: question.schoolId,
        action: AuditAction.DELETE,
        resource: AuditResource.QUESTION,
        resourceId: id,
        success: true,
        metadata: { title: question.title },
      });

      return {
        message: 'سوال با موفقیت حذف شد',
        deleted: true,
      };
    }
  }

  // ==========================================
  // 2. EXAM MANAGEMENT (مدیریت آزمون)
  // ==========================================

  async createExam(dto: CreateExamDto, currentUser: any) {
    const schoolId = currentUser.schoolId || dto.schoolId;
    if (!schoolId) {
      throw new BadRequestException('شناسه مدرسه الزامی است');
    }

    const classObj = await this.prisma.class.findUnique({
      where: { id: dto.classId },
      include: { classTeachers: true },
    });
    if (!classObj) throw new NotFoundException('کلاس مورد نظر یافت نشد');
    if (classObj.schoolId !== schoolId) {
      throw new ForbiddenException('کلاس متعلق به این مدرسه نیست');
    }

    let teacherId = dto.teacherId;
    if (currentUser.role === Role.TEACHER) {
      teacherId = currentUser.teacherProfile?.id;
      if (!teacherId) throw new ForbiddenException('پروفایل دبیر یافت نشد');

      const isTeacherAssigned =
        classObj.teacherId === teacherId ||
        classObj.classTeachers.some((ct) => ct.teacherId === teacherId);

      if (!isTeacherAssigned) {
        throw new ForbiddenException('شما دبیر منتسب به این کلاس نیستید');
      }
    } else if (!teacherId) {
      teacherId = classObj.teacherId || classObj.classTeachers[0]?.teacherId;
      if (!teacherId) {
        throw new BadRequestException('دبیر برای این آزمون مشخص نشده است');
      }
    }

    const startAt = new Date(dto.startAt);
    const endAt = new Date(dto.endAt);
    if (endAt <= startAt) {
      throw new BadRequestException('زمان پایان آزمون باید بعد از زمان شروع باشد');
    }

    const exam = await this.prisma.exam.create({
      data: {
        schoolId,
        courseId: dto.courseId,
        classId: dto.classId,
        teacherId,
        title: dto.title,
        description: dto.description || null,
        type: dto.type || 'ONLINE',
        status: ExamStatus.DRAFT,
        durationMinutes: dto.durationMinutes ?? 60,
        totalScore: dto.totalScore ?? 20.0,
        passingScore: dto.passingScore ?? 10.0,
        startAt,
        endAt,
        shuffleQuestions: dto.shuffleQuestions ?? false,
        shuffleOptions: dto.shuffleOptions ?? false,
        showResultsImmediately: dto.showResultsImmediately ?? false,
        allowReview: dto.allowReview ?? true,
        maxAttempts: dto.maxAttempts ?? 1,
      },
      include: {
        course: true,
        class: true,
        teacher: { include: { user: { select: SAFE_USER_SELECT } } },
      },
    });

    await this.auditLogService.log({
      actorUserId: currentUser?.id || null,
      schoolId: currentUser.schoolId,
      action: AuditAction.CREATE,
      resource: AuditResource.EXAM,
      resourceId: exam.id,
      success: true,
      metadata: { title: exam.title, classId: exam.classId },
    });

    return exam;
  }

  async findAllExams(params: any, currentUser: any) {
    const where: any = {};

    if (currentUser.role !== Role.SUPER_ADMIN) {
      where.schoolId = currentUser.schoolId;
    } else if (params.schoolId) {
      where.schoolId = params.schoolId;
    }

    if (currentUser.role === Role.TEACHER) {
      const teacherProfileId = currentUser.teacherProfile?.id;
      where.OR = [
        { teacherId: teacherProfileId },
        { class: { classTeachers: { some: { teacherId: teacherProfileId } } } },
      ];
    } else if (currentUser.role === Role.STUDENT) {
      const studentProfileId = currentUser.studentProfile?.id;
      const enrollments = await this.prisma.enrollment.findMany({
        where: { studentId: studentProfileId },
        select: { classId: true },
      });
      const classIds = enrollments.map((e) => e.classId);
      where.classId = { in: classIds };
      where.status = { in: [ExamStatus.SCHEDULED, ExamStatus.ACTIVE, ExamStatus.COMPLETED] };
    } else if (currentUser.role === Role.COUNSELOR) {
      const counselorId = currentUser.counselorProfile?.id;
      const students = await this.prisma.studentProfile.findMany({
        where: { counselorId },
        include: { enrollments: true },
      });
      const classIds = Array.from(
        new Set(students.flatMap((s) => s.enrollments.map((e) => e.classId))),
      );
      where.classId = { in: classIds };
    }

    if (params.classId) {
      if (currentUser.role === Role.STUDENT || currentUser.role === Role.COUNSELOR) {
        const allowedClassIds: string[] = where.classId?.in || [];
        where.classId = allowedClassIds.includes(params.classId) ? params.classId : '__NONE__';
      } else {
        where.classId = params.classId;
      }
    }
    if (params.courseId) where.courseId = params.courseId;
    if (params.status) where.status = params.status;
    if (params.type) where.type = params.type;

    if (params.startDate || params.endDate) {
      where.startAt = {};
      if (params.startDate) where.startAt.gte = new Date(params.startDate);
      if (params.endDate) where.startAt.lte = new Date(params.endDate);
    }

    if (params.search) {
      where.OR = [
        { title: { contains: params.search, mode: 'insensitive' } },
        { description: { contains: params.search, mode: 'insensitive' } },
      ];
    }

    const { isPaginated, page, limit, skip } = parsePagination(params);

    let orderBy: any = { startAt: 'desc' };
    if (params.sortBy) {
      const allowed = ['startAt', 'endAt', 'createdAt', 'title', 'totalScore', 'status'];
      if (allowed.includes(params.sortBy)) {
        orderBy = { [params.sortBy]: params.sortOrder === 'asc' ? 'asc' : 'desc' };
      }
    }

    const [total, exams] = await Promise.all([
      isPaginated ? this.prisma.exam.count({ where }) : Promise.resolve(0),
      this.prisma.exam.findMany({
        where,
        include: {
          course: true,
          class: true,
          teacher: { include: { user: { select: { firstName: true, lastName: true } } } },
          _count: {
            select: {
              examQuestions: true,
              assignments: true,
              attempts: true,
            },
          },
        },
        orderBy,
        skip: isPaginated ? skip : undefined,
        take: isPaginated ? limit : undefined,
      }),
    ]);

    let finalExams: any[] = exams;

    // If student, attach assignment and attempt information
    if (currentUser.role === Role.STUDENT && currentUser.studentProfile?.id) {
      const studentId = currentUser.studentProfile.id;
      const examIds = exams.map((e) => e.id);

      const [assignments, attempts, results] = await Promise.all([
        this.prisma.examAssignment.findMany({
          where: { examId: { in: examIds }, studentId },
        }),
        this.prisma.examAttempt.findMany({
          where: { examId: { in: examIds }, studentId },
          orderBy: { startedAt: 'desc' },
        }),
        this.prisma.examResult.findMany({
          where: { examId: { in: examIds }, studentId },
        }),
      ]);

      finalExams = exams.map((exam) => ({
        ...exam,
        myAssignment: assignments.find((a) => a.examId === exam.id) || null,
        myAttempts: attempts.filter((at) => at.examId === exam.id),
        myResult: results.find((r) => r.examId === exam.id) || null,
      }));
    }

    return paginateResponse(finalExams, total || finalExams.length, page, limit, isPaginated);
  }

  async findOneExam(id: string, currentUser: any) {
    const exam = await this.prisma.exam.findUnique({
      where: { id },
      include: {
        course: true,
        class: true,
        teacher: { include: { user: { select: { firstName: true, lastName: true } } } },
        examQuestions: {
          orderBy: { orderIndex: 'asc' },
          include: { question: true },
        },
      },
    });
    if (!exam) throw new NotFoundException('آزمون مورد نظر یافت نشد');

    if (currentUser.role !== Role.SUPER_ADMIN && exam.schoolId !== currentUser.schoolId) {
      throw new ForbiddenException('دسترسی به این آزمون غیرمجاز است');
    }

    // Security check for student: strip answer keys if not finalized & published
    if (currentUser.role === Role.STUDENT) {
      const studentId = currentUser.studentProfile?.id;
      const isEnrolled = await this.prisma.enrollment.findUnique({
        where: { classId_studentId: { classId: exam.classId, studentId } },
      });
      if (!isEnrolled) {
        throw new ForbiddenException('شما در کلاس این آزمون ثبت‌نام نکرده‌اید');
      }

      // Check if student has an attempt or result
      const myAttempt = await this.prisma.examAttempt.findFirst({
        where: { examId: exam.id, studentId },
        orderBy: { startedAt: 'desc' },
      });

      const myResult = await this.prisma.examResult.findUnique({
        where: { examId_studentId: { examId: exam.id, studentId } },
      });

      const canViewFull =
        (exam.isPublished || exam.showResultsImmediately) &&
        myAttempt?.status === ExamAttemptStatus.GRADED;

      if (!canViewFull) {
        // Strip correct answer info from snapshot
        const safeQuestions = exam.examQuestions.map((eq) => {
          const snapshot = (eq.questionSnapshot as any) || {};
          const safeMedia =
            snapshot.media?.filter(
              (m: any) =>
                m.purpose === MediaAttachmentPurpose.QUESTION_BODY ||
                !m.purpose,
            ) || [];
          const safeOptions = snapshot.options?.map((opt: any) => ({
            id: opt.id,
            text: opt.text,
            orderIndex: opt.orderIndex,
            media: opt.media || [],
          }));

          return {
            id: eq.id,
            orderIndex: eq.orderIndex,
            score: eq.score,
            questionSnapshot: {
              id: snapshot.id,
              title: snapshot.title,
              content: snapshot.content,
              type: snapshot.type,
              difficulty: snapshot.difficulty,
              media: safeMedia,
              options: safeOptions,
            },
          };
        });

        return {
          ...exam,
          examQuestions: safeQuestions,
          myAttempt,
          myResult,
        };
      }

      return { ...exam, myAttempt, myResult };
    }

    return exam;
  }

  async updateExam(id: string, dto: UpdateExamDto, currentUser: any) {
    const exam = await this.findOneExam(id, currentUser);
    this.assertCanManageExam(exam, currentUser);

    if (exam.status === ExamStatus.COMPLETED || exam.status === ExamStatus.CANCELLED) {
      throw new BadRequestException('آزمون پایان‌یافته یا لغوشده قابل ویرایش نیست');
    }

    const attemptsCount = await this.prisma.examAttempt.count({ where: { examId: id } });
    if (attemptsCount > 0) {
      if (dto.courseId && dto.courseId !== exam.courseId) {
        throw new BadRequestException('امکان تغییر درس آزمون دارای پاسخ وجود ندارد');
      }
      if (dto.classId && dto.classId !== exam.classId) {
        throw new BadRequestException('امکان تغییر کلاس آزمون دارای پاسخ وجود ندارد');
      }
      if (dto.totalScore !== undefined && dto.totalScore !== exam.totalScore) {
        throw new BadRequestException('امکان تغییر بارم کل آزمون دارای پاسخ وجود ندارد');
      }
      if (dto.durationMinutes !== undefined && dto.durationMinutes !== exam.durationMinutes) {
        throw new BadRequestException('امکان تغییر مدت زمان آزمون دارای پاسخ وجود ندارد');
      }
    }

    if (exam.status === ExamStatus.ACTIVE) {
      // In ACTIVE status, structural changes (course, class, totalScore, type, startAt) are forbidden.
      if (dto.courseId && dto.courseId !== exam.courseId) {
        throw new BadRequestException('امکان تغییر درس آزمون در حال برگزاری وجود ندارد');
      }
      if (dto.classId && dto.classId !== exam.classId) {
        throw new BadRequestException('امکان تغییر کلاس آزمون در حال برگزاری وجود ندارد');
      }
      if (dto.totalScore !== undefined && dto.totalScore !== exam.totalScore) {
        throw new BadRequestException('امکان تغییر بارم کل آزمون در حال برگزاری وجود ندارد');
      }
      if (dto.type && dto.type !== exam.type) {
        throw new BadRequestException('امکان تغییر نوع آزمون در حال برگزاری وجود ندارد');
      }
      if (dto.startAt && new Date(dto.startAt).getTime() !== new Date(exam.startAt).getTime()) {
        throw new BadRequestException('امکان تغییر زمان شروع آزمون در حال برگزاری وجود ندارد');
      }
    }

    if (exam.status === ExamStatus.SCHEDULED) {
      // In SCHEDULED status, cannot change class or course
      if (dto.courseId && dto.courseId !== exam.courseId) {
        throw new BadRequestException('امکان تغییر درس آزمون زمان‌بندی‌شده وجود ندارد');
      }
      if (dto.classId && dto.classId !== exam.classId) {
        throw new BadRequestException('امکان تغییر کلاس آزمون زمان‌بندی‌شده وجود ندارد');
      }
    }

    const updated = await this.prisma.exam.update({
      where: { id },
      data: {
        title: dto.title,
        description: dto.description,
        courseId: dto.courseId,
        classId: dto.classId,
        type: dto.type,
        status: dto.status,
        durationMinutes: dto.durationMinutes,
        totalScore: dto.totalScore,
        passingScore: dto.passingScore,
        startAt: dto.startAt ? new Date(dto.startAt) : undefined,
        endAt: dto.endAt ? new Date(dto.endAt) : undefined,
        shuffleQuestions: dto.shuffleQuestions,
        shuffleOptions: dto.shuffleOptions,
        showResultsImmediately: dto.showResultsImmediately,
        allowReview: dto.allowReview,
        maxAttempts: dto.maxAttempts,
      },
      include: { course: true, class: true },
    });

    await this.auditLogService.log({
      actorUserId: currentUser?.id || null,
      schoolId: exam.schoolId,
      action: AuditAction.UPDATE,
      resource: AuditResource.EXAM,
      resourceId: updated.id,
      success: true,
      metadata: { title: updated.title, status: updated.status, updatedFields: Object.keys(dto) },
    });

    return updated;
  }

  async deleteExam(id: string, currentUser: any) {
    const exam = await this.findOneExam(id, currentUser);
    this.assertCanManageExam(exam, currentUser);

    const attemptsCount = await this.prisma.examAttempt.count({ where: { examId: id } });
    if (attemptsCount > 0) {
      throw new BadRequestException('به دلیل وجود پاسخ‌های ثبت‌شده، امکان حذف آزمون وجود ندارد. می‌توانید آزمون را لغو کنید.');
    }

    if (exam.status !== ExamStatus.DRAFT && exam.status !== ExamStatus.CANCELLED) {
      throw new BadRequestException('تنها آزمون‌های در وضعیت پیش‌نویس یا لغوشده قابل حذف هستند');
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.examAssignment.deleteMany({ where: { examId: id } });
      await tx.examQuestion.deleteMany({ where: { examId: id } });
      await tx.exam.delete({ where: { id } });
    });

    await this.auditLogService.log({
      actorUserId: currentUser?.id || null,
      schoolId: exam.schoolId,
      action: AuditAction.DELETE,
      resource: AuditResource.EXAM,
      resourceId: id,
      success: true,
      metadata: { title: exam.title },
    });

    return { message: 'آزمون با موفقیت حذف شد', deleted: true };
  }

  async bulkDeleteExams(ids: string[], currentUser: any) {
    if (!ids || ids.length === 0) {
      throw new BadRequestException('حداقل یک شناسه برای حذف گروهی آزمون باید ارسال شود');
    }
    const uniqueIds = Array.from(new Set(ids));

    const exams = await this.prisma.exam.findMany({
      where: { id: { in: uniqueIds } },
      include: {
        _count: { select: { attempts: true } },
      },
    });

    if (exams.length !== uniqueIds.length) {
      throw new NotFoundException('یک یا چند آزمون انتخاب‌شده در سامانه یافت نشد');
    }

    for (const exam of exams) {
      this.assertCanManageExam(exam, currentUser);
    }

    const hasAttempts = exams.some((e) => e._count.attempts > 0);
    if (hasAttempts) {
      throw new BadRequestException('امکان حذف گروهی وجود ندارد: یک یا چند آزمون دارای پاسخ‌های ثبت‌شده هستند');
    }

    const invalidStatus = exams.some(
      (e) => e.status !== ExamStatus.DRAFT && e.status !== ExamStatus.CANCELLED,
    );
    if (invalidStatus) {
      throw new BadRequestException('تنها آزمون‌های در وضعیت پیش‌نویس یا لغوشده قابل حذف هستند');
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.examAssignment.deleteMany({ where: { examId: { in: uniqueIds } } });
      await tx.examQuestion.deleteMany({ where: { examId: { in: uniqueIds } } });
      await tx.exam.deleteMany({ where: { id: { in: uniqueIds } } });
    });

    const schoolId = exams[0]?.schoolId || currentUser?.schoolId || null;

    await this.auditLogService.log({
      actorUserId: currentUser?.id || null,
      schoolId,
      action: AuditAction.DELETE,
      resource: AuditResource.EXAM,
      resourceId: uniqueIds[0],
      success: true,
      metadata: { bulk: true, count: uniqueIds.length, examIds: uniqueIds },
    });

    return {
      success: true,
      count: uniqueIds.length,
      message: `${uniqueIds.length} آزمون با موفقیت حذف شدند`,
    };
  }

  async cancelExam(id: string, currentUser: any) {
    const exam = await this.findOneExam(id, currentUser);
    this.assertCanManageExam(exam, currentUser);

    if (exam.status === ExamStatus.COMPLETED) {
      throw new BadRequestException('امکان لغو آزمون پایان‌یافته وجود ندارد');
    }

    const updated = await this.prisma.exam.update({
      where: { id },
      data: { status: ExamStatus.CANCELLED },
      include: { course: true, class: true },
    });

    await this.auditLogService.log({
      actorUserId: currentUser?.id || null,
      schoolId: exam.schoolId,
      action: AuditAction.UPDATE,
      resource: AuditResource.EXAM,
      resourceId: id,
      success: true,
      metadata: { title: exam.title, action: 'cancel' },
    });

    return updated;
  }

  // ==========================================
  // 3. EXAM QUESTIONS & SNAPSHOTS (الحاق سوالات)
  // ==========================================

  async addQuestionsToExam(examId: string, dto: AddQuestionsToExamDto, currentUser: any) {
    const exam = await this.findOneExam(examId, currentUser);
    this.assertCanManageExam(exam, currentUser);

    if (exam.status !== ExamStatus.DRAFT) {
      throw new BadRequestException('تنها به آزمون‌های در وضعیت پیش‌نویس می‌توان سوال اضافه کرد');
    }

    let currentOrder = await this.prisma.examQuestion.count({ where: { examId } });
    const createdList = [];

    for (const item of dto.questions) {
      currentOrder += 1;
      let snapshot: any = null;

      if (item.questionId) {
        const bankQuestion = await this.prisma.question.findUnique({
          where: { id: item.questionId },
          include: {
            options: {
              include: {
                mediaAttachments: {
                  include: { media: true },
                  orderBy: { order: 'asc' },
                },
              },
              orderBy: { orderIndex: 'asc' },
            },
            mediaAttachments: {
              include: { media: true },
              orderBy: { order: 'asc' },
            },
          },
        });
        if (!bankQuestion) throw new NotFoundException(`سوال بانک با شناسه ${item.questionId} یافت نشد`);

        snapshot = {
          id: bankQuestion.id,
          title: bankQuestion.title,
          content: bankQuestion.content,
          type: bankQuestion.type,
          difficulty: bankQuestion.difficulty,
          explanation: bankQuestion.explanation,
          media: bankQuestion.mediaAttachments.map((ma) => ({
            id: ma.media.id,
            url: ma.media.url,
            fileName: ma.media.fileName,
            originalName: ma.media.originalName,
            mimeType: ma.media.mimeType,
            purpose: ma.purpose,
            order: ma.order,
          })),
          options: bankQuestion.options.map((o) => ({
            id: o.id,
            text: o.text,
            isCorrect: o.isCorrect,
            orderIndex: o.orderIndex,
            explanation: o.explanation,
            media: o.mediaAttachments.map((ma) => ({
              id: ma.media.id,
              url: ma.media.url,
              fileName: ma.media.fileName,
              originalName: ma.media.originalName,
              mimeType: ma.media.mimeType,
              purpose: ma.purpose,
              order: ma.order,
            })),
          })),
        };
      } else if (item.customQuestion) {
        const cq = item.customQuestion;
        snapshot = {
          id: `inline-${Date.now()}-${currentOrder}`,
          title: cq.title,
          content: cq.content,
          type: cq.type,
          difficulty: cq.difficulty || 'MEDIUM',
          explanation: cq.explanation || null,
          options:
            cq.options?.map((o, idx) => ({
              id: `opt-${idx + 1}`,
              text: o.text,
              isCorrect: o.isCorrect,
              orderIndex: o.orderIndex ?? idx,
              explanation: o.explanation || null,
            })) || [],
        };
      } else {
        throw new BadRequestException('باید شناسه سوال یا اطلاعات سوال اختصاصی ارسال شود');
      }

      const eq = await this.prisma.examQuestion.create({
        data: {
          examId,
          questionId: item.questionId || null,
          orderIndex: item.orderIndex ?? currentOrder,
          score: item.score ?? 1.0,
          questionSnapshot: snapshot,
        },
      });
      createdList.push(eq);
    }

    // Recompute total score
    const allQuestions = await this.prisma.examQuestion.findMany({ where: { examId } });
    const newTotalScore = allQuestions.reduce((acc, q) => acc + q.score, 0);
    await this.prisma.exam.update({
      where: { id: examId },
      data: { totalScore: newTotalScore },
    });

    return createdList;
  }

  async removeQuestionFromExam(examId: string, examQuestionId: string, currentUser: any) {
    const exam = await this.findOneExam(examId, currentUser);
    this.assertCanManageExam(exam, currentUser);

    if (exam.status !== ExamStatus.DRAFT) {
      throw new BadRequestException('امکان حذف سوال از آزمون غیر پیش‌نویس وجود ندارد');
    }

    await this.prisma.examQuestion.delete({ where: { id: examQuestionId } });

    // Recompute total score
    const allQuestions = await this.prisma.examQuestion.findMany({ where: { examId } });
    const newTotalScore = allQuestions.reduce((acc, q) => acc + q.score, 0);
    return this.prisma.exam.update({
      where: { id: examId },
      data: { totalScore: newTotalScore },
      include: { examQuestions: true },
    });
  }

  // ==========================================
  // 4. PUBLISHING & ASSIGNMENTS (انتشار و انتساب)
  // ==========================================

  async publishExam(id: string, currentUser: any) {
    const exam = await this.findOneExam(id, currentUser);
    this.assertCanManageExam(exam, currentUser);

    const questionsCount = await this.prisma.examQuestion.count({ where: { examId: id } });
    if (questionsCount === 0) {
      throw new BadRequestException('آزمون بدون سوال قابل انتشار نیست');
    }

    const now = new Date();
    const newStatus = now >= exam.startAt && now <= exam.endAt ? ExamStatus.ACTIVE : ExamStatus.SCHEDULED;

    // Generate assignments for all enrolled students in the class
    const enrollments = await this.prisma.enrollment.findMany({
      where: { classId: exam.classId },
      select: { studentId: true },
    });

    for (const enr of enrollments) {
      await this.prisma.examAssignment.upsert({
        where: { examId_studentId: { examId: id, studentId: enr.studentId } },
        create: {
          examId: id,
          studentId: enr.studentId,
          status: ExamAssignmentStatus.ASSIGNED,
        },
        update: {},
      });
    }

    const updated = await this.prisma.exam.update({
      where: { id },
      data: { status: newStatus },
      include: { assignments: true },
    });

    await this.auditLogService.log({
      actorUserId: currentUser?.id || null,
      schoolId: exam.schoolId,
      action: AuditAction.ACTIVATE,
      resource: AuditResource.EXAM,
      resourceId: id,
      success: true,
      metadata: { title: exam.title, status: newStatus },
    });

    return updated;
  }

  async publishResults(id: string, currentUser: any) {
    const exam = await this.findOneExam(id, currentUser);
    this.assertCanManageExam(exam, currentUser);

    const updated = await this.prisma.exam.update({
      where: { id },
      data: { isPublished: true, status: ExamStatus.COMPLETED },
    });

    await this.auditLogService.log({
      actorUserId: currentUser?.id || null,
      schoolId: exam.schoolId,
      action: AuditAction.UPDATE,
      resource: AuditResource.EXAM_RESULT,
      resourceId: id,
      success: true,
      metadata: { isPublished: true },
    });

    return updated;
  }

  // ==========================================
  // 5. STUDENT TAKING & ATTEMPTS (شرکت در آزمون)
  // ==========================================

  async startAttempt(examId: string, currentUser: any) {
    if (currentUser.role !== Role.STUDENT) {
      throw new ForbiddenException('صرفاً دانش‌آموزان مجاز به شرکت در آزمون هستند');
    }
    const studentId = currentUser.studentProfile?.id;
    if (!studentId) throw new ForbiddenException('پروفایل دانش‌آموز یافت نشد');

    const exam = await this.prisma.exam.findUnique({
      where: { id: examId },
      include: {
        examQuestions: { orderBy: { orderIndex: 'asc' } },
      },
    });
    if (!exam) throw new NotFoundException('آزمون یافت نشد');

    // Check enrollment
    const enrollment = await this.prisma.enrollment.findUnique({
      where: { classId_studentId: { classId: exam.classId, studentId } },
    });
    if (!enrollment) {
      throw new ForbiddenException('شما در کلاس مربوط به این آزمون عضو نیستید');
    }

    // Check timing
    const now = new Date();
    if (now < exam.startAt) {
      throw new BadRequestException('زمان برگزاری آزمون هنوز فرا نرسیده است');
    }
    if (now > exam.endAt) {
      throw new BadRequestException('مهلت شرکت در این آزمون به پایان رسیده است');
    }

    // Check existing in-progress attempt
    const existingAttempt = await this.prisma.examAttempt.findFirst({
      where: {
        examId,
        studentId,
        status: ExamAttemptStatus.IN_PROGRESS,
      },
      include: {
        answers: {
          include: {
            mediaAttachments: {
              include: { media: true },
              orderBy: { order: 'asc' },
            },
          },
        },
      },
    });

    let attempt = existingAttempt;
    if (!attempt) {
      // Check max attempts
      const attemptsCount = await this.prisma.examAttempt.count({
        where: { examId, studentId },
      });
      if (attemptsCount >= exam.maxAttempts) {
        throw new ForbiddenException('سقف دفعات مجاز شرکت در این آزمون به پایان رسیده است');
      }

      attempt = await this.prisma.examAttempt.create({
        data: {
          examId,
          studentId,
          attemptNumber: attemptsCount + 1,
          status: ExamAttemptStatus.IN_PROGRESS,
          startedAt: now,
        },
        include: {
          answers: {
            include: {
              mediaAttachments: {
                include: { media: true },
                orderBy: { order: 'asc' },
              },
            },
          },
        },
      });

      // Update assignment
      await this.prisma.examAssignment.upsert({
        where: { examId_studentId: { examId, studentId } },
        create: {
          examId,
          studentId,
          status: ExamAssignmentStatus.IN_PROGRESS,
        },
        update: { status: ExamAssignmentStatus.IN_PROGRESS },
      });
    }

    // Return safe questions (keys and explanations stripped!)
    const safeQuestions = exam.examQuestions.map((eq) => {
      const snap = (eq.questionSnapshot as any) || {};
      const safeMedia =
        snap.media?.filter(
          (m: any) =>
            m.purpose === MediaAttachmentPurpose.QUESTION_BODY || !m.purpose,
        ) || [];
      const options = snap.options?.map((o: any) => ({
        id: o.id,
        text: o.text,
        orderIndex: o.orderIndex,
        media: o.media || [],
      }));

      return {
        id: eq.id,
        orderIndex: eq.orderIndex,
        score: eq.score,
        title: snap.title,
        content: snap.content,
        type: snap.type,
        difficulty: snap.difficulty,
        media: safeMedia,
        options,
      };
    });

    return {
      attempt: {
        id: attempt.id,
        attemptNumber: attempt.attemptNumber,
        status: attempt.status,
        startedAt: attempt.startedAt,
        durationMinutes: exam.durationMinutes,
        answers: attempt.answers,
      },
      exam: {
        id: exam.id,
        title: exam.title,
        description: exam.description,
        totalScore: exam.totalScore,
        passingScore: exam.passingScore,
        durationMinutes: exam.durationMinutes,
        endAt: exam.endAt,
      },
      questions: safeQuestions,
    };
  }

  async saveAnswer(attemptId: string, dto: SubmitAnswerDto, currentUser: any) {
    const studentId = currentUser.studentProfile?.id;
    const attempt = await this.prisma.examAttempt.findUnique({
      where: { id: attemptId },
      include: { exam: true },
    });
    if (!attempt) throw new NotFoundException('جلسه آزمون یافت نشد');
    if (attempt.studentId !== studentId) {
      throw new ForbiddenException('این جلسه آزمون متعلق به شما نیست');
    }
    if (attempt.status !== ExamAttemptStatus.IN_PROGRESS) {
      throw new BadRequestException('این جلسه آزمون در وضعیت فعال قرار ندارد');
    }

    // Server-side timing check
    const elapsedMinutes = (Date.now() - new Date(attempt.startedAt).getTime()) / (1000 * 60);
    if (elapsedMinutes > attempt.exam.durationMinutes + 2) {
      // 2 mins grace period for network delays
      await this.prisma.examAttempt.update({
        where: { id: attemptId },
        data: { status: ExamAttemptStatus.AUTO_SUBMITTED, submittedAt: new Date() },
      });
      throw new ForbiddenException('مهلت زمانی آزمون به پایان رسیده است');
    }

    // Upsert student answer
    const answer = await this.prisma.studentAnswer.upsert({
      where: {
        attemptId_examQuestionId: {
          attemptId,
          examQuestionId: dto.examQuestionId,
        },
      },
      create: {
        attemptId,
        examQuestionId: dto.examQuestionId,
        selectedOptionIds: dto.selectedOptionIds || [],
        textAnswer: dto.textAnswer || null,
      },
      update: {
        selectedOptionIds: dto.selectedOptionIds || [],
        textAnswer: dto.textAnswer || null,
        updatedAt: new Date(),
      },
    });

    if (dto.mediaIds !== undefined) {
      await this.prisma.mediaAttachment.deleteMany({
        where: {
          studentAnswerId: answer.id,
          purpose: MediaAttachmentPurpose.STUDENT_ANSWER,
        },
      });

      for (let i = 0; i < dto.mediaIds.length; i++) {
        const mediaId = dto.mediaIds[i];
        await this.prisma.mediaAttachment.create({
          data: {
            mediaId,
            studentAnswerId: answer.id,
            purpose: MediaAttachmentPurpose.STUDENT_ANSWER,
            order: i,
          },
        });
      }
    }

    return { success: true, answerId: answer.id, savedAt: answer.updatedAt };
  }

  async submitAttempt(attemptId: string, currentUser: any) {
    const studentId = currentUser.studentProfile?.id;
    const attempt = await this.prisma.examAttempt.findUnique({
      where: { id: attemptId },
      include: {
        exam: {
          include: { examQuestions: true },
        },
        answers: true,
      },
    });
    if (!attempt) throw new NotFoundException('جلسه آزمون یافت نشد');
    if (attempt.studentId !== studentId) {
      throw new ForbiddenException('این جلسه آزمون متعلق به شما نیست');
    }
    if (attempt.status !== ExamAttemptStatus.IN_PROGRESS) {
      throw new BadRequestException('آزمون قبلاً ثبت نهایی شده است');
    }

    const now = new Date();
    const durationSpent = Math.max(
      1,
      Math.round((now.getTime() - new Date(attempt.startedAt).getTime()) / 60000),
    );

    // Auto-grade objective questions
    let totalScore = 0;
    let hasSubjectiveQuestions = false;
    const answerUpdates: Array<{ id: string; score: number; isCorrect: boolean; isAutoGraded: boolean }> = [];

    for (const eq of attempt.exam.examQuestions) {
      const snap = (eq.questionSnapshot as any) || {};
      const answer = attempt.answers.find((a) => a.examQuestionId === eq.id);

      if (
        snap.type === QuestionType.MULTIPLE_CHOICE ||
        snap.type === QuestionType.TRUE_FALSE
      ) {
        const correctOpt = snap.options?.find((o: any) => o.isCorrect === true);
        const isMatch =
          answer &&
          answer.selectedOptionIds.length === 1 &&
          answer.selectedOptionIds[0] === correctOpt?.id;

        const score = isMatch ? eq.score : 0;
        totalScore += score;

        if (answer) {
          answerUpdates.push({
            id: answer.id,
            score,
            isCorrect: !!isMatch,
            isAutoGraded: true,
          });
        }
      } else if (snap.type === QuestionType.MULTIPLE_SELECT) {
        const correctIds =
          snap.options?.filter((o: any) => o.isCorrect).map((o: any) => o.id) || [];
        const studentSelected = answer?.selectedOptionIds || [];

        const isExactMatch =
          correctIds.length === studentSelected.length &&
          correctIds.every((id: string) => studentSelected.includes(id));

        const score = isExactMatch ? eq.score : 0;
        totalScore += score;

        if (answer) {
          answerUpdates.push({
            id: answer.id,
            score,
            isCorrect: isMatchScore(isExactMatch),
            isAutoGraded: true,
          });
        }
      } else {
        // Essay or Short answer requires manual grading
        hasSubjectiveQuestions = true;
      }
    }

    const finalStatus = hasSubjectiveQuestions
      ? ExamAttemptStatus.SUBMITTED
      : ExamAttemptStatus.GRADED;

    const percentage = attempt.exam.totalScore > 0
      ? (totalScore / attempt.exam.totalScore) * 100
      : 0;
    const isPassed = totalScore >= attempt.exam.passingScore;

    await this.prisma.$transaction(async (tx) => {
      for (const au of answerUpdates) {
        await tx.studentAnswer.update({
          where: { id: au.id },
          data: { score: au.score, isCorrect: au.isCorrect, isAutoGraded: au.isAutoGraded },
        });
      }

      await tx.examAttempt.update({
        where: { id: attemptId },
        data: {
          status: finalStatus,
          submittedAt: now,
          durationMinutes: durationSpent,
          score: hasSubjectiveQuestions ? null : totalScore,
          percentage: hasSubjectiveQuestions ? null : percentage,
          isPassed: hasSubjectiveQuestions ? null : isPassed,
          gradedAt: hasSubjectiveQuestions ? null : now,
        },
      });

      // Update assignment status
      await tx.examAssignment.update({
        where: { examId_studentId: { examId: attempt.examId, studentId } },
        data: {
          status: hasSubjectiveQuestions
            ? ExamAssignmentStatus.SUBMITTED
            : ExamAssignmentStatus.GRADED,
        },
      });

      // If all auto-graded, create or update ExamResult
      if (!hasSubjectiveQuestions) {
        await tx.examResult.upsert({
          where: { examId_studentId: { examId: attempt.examId, studentId } },
          create: {
            examId: attempt.examId,
            studentId,
            attemptId,
            totalScore,
            maxScore: attempt.exam.totalScore,
            percentage,
            isPassed,
            status: ExamResultStatus.FINALIZED,
            publishedAt: attempt.exam.isPublished ? now : null,
          },
          update: {
            attemptId,
            totalScore,
            maxScore: attempt.exam.totalScore,
            percentage,
            isPassed,
            status: ExamResultStatus.FINALIZED,
            publishedAt: attempt.exam.isPublished ? now : null,
          },
        });
      }
    });

    return {
      success: true,
      status: finalStatus,
      durationSpent,
      totalScore: hasSubjectiveQuestions ? undefined : totalScore,
      percentage: hasSubjectiveQuestions ? undefined : percentage,
      isPassed: hasSubjectiveQuestions ? undefined : isPassed,
      hasSubjectiveQuestions,
    };
  }

  // ==========================================
  // 6. TEACHER GRADING (تصحیح سوالات تشریحی)
  // ==========================================

  async getSubmissionsForGrading(examId: string, currentUser: any) {
    const exam = await this.findOneExam(examId, currentUser);
    this.assertCanManageExam(exam, currentUser);

    return this.prisma.examAttempt.findMany({
      where: {
        examId,
        status: { in: [ExamAttemptStatus.SUBMITTED, ExamAttemptStatus.GRADED, ExamAttemptStatus.AUTO_SUBMITTED] },
      },
      include: {
        student: { include: { user: { select: { firstName: true, lastName: true, username: true } } } },
        answers: {
          include: {
            examQuestion: true,
            mediaAttachments: {
              include: { media: true },
              orderBy: { order: 'asc' },
            },
          },
        },
      },
      orderBy: { submittedAt: 'desc' },
    });
  }

  async gradeAttempt(attemptId: string, dto: GradeAttemptDto, currentUser: any) {
    const attempt = await this.prisma.examAttempt.findUnique({
      where: { id: attemptId },
      include: {
        exam: { include: { examQuestions: true } },
        answers: true,
      },
    });
    if (!attempt) throw new NotFoundException('جلسه آزمون یافت نشد');
    this.assertCanManageExam(attempt.exam, currentUser);

    const updated = await this.prisma.$transaction(async (tx) => {
      // Apply manual grades
      for (const g of dto.grades) {
        await tx.studentAnswer.update({
          where: { id: g.studentAnswerId },
          data: {
            score: g.score,
            teacherFeedback: g.teacherFeedback || null,
            gradedAt: new Date(),
            gradedById: currentUser.id,
            isCorrect: g.score > 0,
          },
        });

        if (g.feedbackMediaIds !== undefined) {
          await tx.mediaAttachment.deleteMany({
            where: {
              studentAnswerId: g.studentAnswerId,
              purpose: MediaAttachmentPurpose.TEACHER_FEEDBACK,
            },
          });

          for (let i = 0; i < g.feedbackMediaIds.length; i++) {
            const mediaId = g.feedbackMediaIds[i];
            await tx.mediaAttachment.create({
              data: {
                mediaId,
                studentAnswerId: g.studentAnswerId,
                purpose: MediaAttachmentPurpose.TEACHER_FEEDBACK,
                order: i,
              },
            });
          }
        }
      }

      // Refresh answers and recalculate total score
      const allAnswers = await tx.studentAnswer.findMany({
        where: { attemptId },
      });

      const totalScore = allAnswers.reduce((sum, a) => sum + (a.score ?? 0), 0);
      const percentage =
        attempt.exam.totalScore > 0
          ? (totalScore / attempt.exam.totalScore) * 100
          : 0;
      const isPassed = totalScore >= attempt.exam.passingScore;

      const updatedAttempt = await tx.examAttempt.update({
        where: { id: attemptId },
        data: {
          score: totalScore,
          percentage,
          isPassed,
          status: ExamAttemptStatus.GRADED,
          teacherNotes: dto.teacherNotes || null,
          gradedAt: new Date(),
          gradedById: currentUser.id,
        },
        include: { answers: true },
      });

      // Update assignment
      await tx.examAssignment.update({
        where: {
          examId_studentId: {
            examId: attempt.examId,
            studentId: attempt.studentId,
          },
        },
        data: { status: ExamAssignmentStatus.GRADED },
      });

      // Finalize ExamResult
      await tx.examResult.upsert({
        where: {
          examId_studentId: {
            examId: attempt.examId,
            studentId: attempt.studentId,
          },
        },
        create: {
          examId: attempt.examId,
          studentId: attempt.studentId,
          attemptId,
          totalScore,
          maxScore: attempt.exam.totalScore,
          percentage,
          isPassed,
          status: ExamResultStatus.FINALIZED,
          publishedAt: attempt.exam.isPublished ? new Date() : null,
        },
        update: {
          attemptId,
          totalScore,
          maxScore: attempt.exam.totalScore,
          percentage,
          isPassed,
          status: ExamResultStatus.FINALIZED,
          publishedAt: attempt.exam.isPublished ? new Date() : null,
        },
      });

      return updatedAttempt;
    });

    await this.auditLogService.log({
      actorUserId: currentUser?.id || null,
      schoolId: attempt.exam.schoolId,
      action: AuditAction.UPDATE,
      resource: AuditResource.EXAM,
      resourceId: attempt.examId,
      success: true,
      metadata: { attemptId, totalScore: updated.score, isPassed: updated.isPassed },
    });

    return updated;
  }

  // ==========================================
  // 7. RESULTS & REPORTS (کارنامه و گزارشات)
  // ==========================================

  async getExamResults(examId: string, currentUser: any) {
    const exam = await this.prisma.exam.findUnique({
      where: { id: examId },
      include: { class: true, course: true },
    });
    if (!exam) throw new NotFoundException('آزمون یافت نشد');

    if (currentUser.role !== Role.SUPER_ADMIN && exam.schoolId !== currentUser.schoolId) {
      throw new ForbiddenException('دسترسی به این آزمون غیرمجاز است');
    }

    let results = await this.prisma.examResult.findMany({
      where: { examId },
      include: {
        student: {
          include: {
            user: { select: { firstName: true, lastName: true, username: true } },
            counselor: { include: { user: { select: { firstName: true, lastName: true } } } },
          },
        },
        attempt: true,
      },
      orderBy: { totalScore: 'desc' },
    });

    // Counselor scope filter: only assigned students
    if (currentUser.role === Role.COUNSELOR) {
      const counselorId = currentUser.counselorProfile?.id;
      results = results.filter((r) => r.student.counselorId === counselorId);
    }

    const totalStudents = results.length;
    const averageScore = totalStudents > 0
      ? results.reduce((acc, r) => acc + r.totalScore, 0) / totalStudents
      : 0;
    const passedCount = results.filter((r) => r.isPassed).length;
    const passRate = totalStudents > 0 ? (passedCount / totalStudents) * 100 : 0;

    return {
      exam: {
        id: exam.id,
        title: exam.title,
        course: exam.course?.name || '—',
        class: exam.class?.name || '—',
        totalScore: exam.totalScore,
        passingScore: exam.passingScore,
        isPublished: exam.isPublished,
      },
      stats: {
        totalStudents,
        averageScore: Number(averageScore.toFixed(2)),
        passedCount,
        passRate: Number(passRate.toFixed(1)),
      },
      results,
    };
  }

  async getMyResult(examId: string, currentUser: any) {
    if (currentUser.role !== Role.STUDENT) {
      throw new ForbiddenException('صرفاً دانش‌آموزان دسترسی به کارنامه فردی دارند');
    }
    const studentId = currentUser.studentProfile?.id;

    const exam = await this.prisma.exam.findUnique({
      where: { id: examId },
      include: {
        course: true,
        class: true,
        examQuestions: { orderBy: { orderIndex: 'asc' } },
      },
    });
    if (!exam) throw new NotFoundException('آزمون یافت نشد');

    const result = await this.prisma.examResult.findUnique({
      where: { examId_studentId: { examId, studentId } },
      include: {
        attempt: {
          include: {
            answers: {
              include: {
                mediaAttachments: {
                  include: { media: true },
                  orderBy: { order: 'asc' },
                },
              },
            },
          },
        },
      },
    });

    if (!result) {
      throw new NotFoundException('نتیجه‌ای برای شما در این آزمون ثبت نشده است');
    }

    const canSeeDetails = exam.isPublished || exam.showResultsImmediately;

    if (!canSeeDetails) {
      return {
        examTitle: exam.title,
        status: 'PENDING_PUBLICATION',
        message: 'نتایج هنوز توسط دبیر یا مدیر منتشر نشده است',
      };
    }

    return {
      examTitle: exam.title,
      courseName: exam.course?.name || '—',
      className: exam.class?.name || '—',
      totalScore: result.totalScore,
      maxScore: result.maxScore,
      percentage: result.percentage,
      isPassed: result.isPassed,
      publishedAt: result.publishedAt,
      attempt: result.attempt,
      questions: exam.examQuestions.map((eq) => ({
        id: eq.id,
        orderIndex: eq.orderIndex,
        score: eq.score,
        snapshot: eq.questionSnapshot,
      })),
    };
  }

  // Helper
  private assertCanManageExam(exam: any, currentUser: any) {
    if (currentUser.role === Role.SUPER_ADMIN) return;
    if (currentUser.role === Role.SCHOOL_ADMIN) {
      if (exam.schoolId !== currentUser.schoolId) {
        throw new ForbiddenException('مدیر مدرسه صرفاً به آزمون‌های مدرسه خود دسترسی دارد');
      }
      return;
    }
    if (currentUser.role === Role.TEACHER) {
      if (exam.teacherId !== currentUser.teacherProfile?.id) {
        throw new ForbiddenException('شما مالک این آزمون نیستید و اجازه تغییر آن را ندارید');
      }
      return;
    }
    throw new ForbiddenException('شما اجازه مدیریت این آزمون را ندارید');
  }
}

function isMatchScore(val: boolean): boolean {
  return val;
}

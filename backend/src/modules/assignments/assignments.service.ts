import { Injectable, NotFoundException, ConflictException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { CreateAssignmentDto } from './dto/create-assignment.dto';
import { UpdateAssignmentDto } from './dto/update-assignment.dto';
import { SubmitAssignmentDto } from './dto/submit-assignment.dto';
import { GradeSubmissionDto } from './dto/grade-submission.dto';
import { AssignmentStatus, Role, AuditAction, AuditResource, NotificationType } from '@prisma/client';
import { AuditLogService } from '../audit-logs/audit-logs.service';
import { NotificationsService } from '../notifications/notifications.service';
import { parsePagination, paginateResponse } from '../../common/utils/pagination.util';
import { SAFE_USER_SELECT } from '../../common/utils/user-select.util';

@Injectable()
export class AssignmentsService {
  constructor(
    private prisma: PrismaService,
    private auditLogService: AuditLogService,
    private notificationsService: NotificationsService,
  ) {}

  async create(dto: CreateAssignmentDto, teacherProfileId: string, currentUser?: any) {
    const classObj = await this.prisma.class.findUnique({
      where: { id: dto.classId },
      include: { classTeachers: true },
    });
    if (!classObj) {
      throw new NotFoundException('کلاس مورد نظر یافت نشد');
    }

    // Check if teacher is assigned to this class
    const isAssigned =
      classObj.teacherId === teacherProfileId ||
      classObj.classTeachers.some((ct) => ct.teacherId === teacherProfileId);

    if (!isAssigned) {
      throw new ForbiddenException('شما به عنوان دبیر این کلاس تعیین نشده‌اید');
    }

    const assignment = await this.prisma.assignment.create({
      data: {
        title: dto.title,
        description: dto.description,
        classId: dto.classId,
        teacherId: teacherProfileId,
        courseId: dto.courseId,
        workspaceId: dto.workspaceId || undefined,
        lessonId: dto.lessonId || undefined,
        status: dto.status || 'PUBLISHED',
        dueDate: dto.dueDate ? new Date(dto.dueDate) : undefined,
      },
      include: {
        class: true,
        course: true,
        teacher: { include: { user: { select: SAFE_USER_SELECT } } },
      },
    });

    await this.auditLogService.log({
      actorUserId: currentUser?.id || null,
      schoolId: classObj.schoolId,
      action: AuditAction.CREATE,
      resource: AuditResource.ASSIGNMENT,
      resourceId: assignment.id,
      success: true,
      metadata: { title: assignment.title, classId: assignment.classId },
    });

    const enrollments = await this.prisma.enrollment.findMany({
      where: { classId: dto.classId },
      select: { studentId: true },
    });
    for (const enr of enrollments) {
      await this.notificationsService.notifyStudentAndParents(enr.studentId, {
        schoolId: classObj.schoolId,
        type: NotificationType.ASSIGNMENT_CREATED,
        title: 'تکلیف جدید ثبت شد',
        message: `تکلیف «${assignment.title}» برای کلاس شما ثبت گردید`,
        metadata: { assignmentId: assignment.id },
      });
    }

    return assignment;
  }

  async findAll(params: {
    teacherProfileId?: string;
    studentProfileId?: string;
    classId?: string;
    courseId?: string;
    schoolId?: string;
    search?: string;
    page?: number | string;
    limit?: number | string;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
  }) {
    const where: any = {};

    if (params.teacherProfileId) {
      where.OR = [
        { teacherId: params.teacherProfileId },
        { class: { classTeachers: { some: { teacherId: params.teacherProfileId } } } },
      ];
    }

    if (params.classId) {
      where.classId = params.classId;
    }

    if (params.courseId) {
      where.courseId = params.courseId;
    }

    if (params.studentProfileId) {
      where.class = {
        enrollments: {
          some: { studentId: params.studentProfileId },
        },
      };
    }

    if (params.schoolId) {
      where.class = { ...(where.class || {}), schoolId: params.schoolId };
    }

    if (params.search) {
      const searchCondition = [
        { title: { contains: params.search, mode: 'insensitive' } },
        { description: { contains: params.search, mode: 'insensitive' } },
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
      const allowed = ['createdAt', 'dueDate', 'title', 'totalScore'];
      if (allowed.includes(params.sortBy)) {
        orderBy = { [params.sortBy]: params.sortOrder === 'asc' ? 'asc' : 'desc' };
      }
    }

    const [total, assignments] = await Promise.all([
      isPaginated ? this.prisma.assignment.count({ where }) : Promise.resolve(0),
      this.prisma.assignment.findMany({
        where,
        include: {
          class: true,
          course: true,
          teacher: { include: { user: { select: SAFE_USER_SELECT } } },
          submissions: {
            where: params.studentProfileId ? { studentId: params.studentProfileId } : undefined,
            include: {
              student: { include: { user: { select: SAFE_USER_SELECT } } },
            },
          },
        },
        orderBy,
        skip: isPaginated ? skip : undefined,
        take: isPaginated ? limit : undefined,
      }),
    ]);

    return paginateResponse(assignments, total || assignments.length, page, limit, isPaginated);
  }

  async findOne(id: string, currentUser?: any) {
    const assignment = await this.prisma.assignment.findUnique({
      where: { id },
      include: {
        class: true,
        course: true,
        teacher: { include: { user: { select: SAFE_USER_SELECT } } },
        submissions: {
          include: {
            student: { include: { user: { select: SAFE_USER_SELECT } } },
          },
        },
      },
    });

    if (!assignment) {
      throw new NotFoundException('تکلیف مورد نظر یافت نشد');
    }

    if (currentUser && currentUser.role !== Role.SUPER_ADMIN) {
      if (currentUser.schoolId && assignment.class.schoolId !== currentUser.schoolId) {
        throw new ForbiddenException('دسترسی به تکالیف مدرسه دیگر امکان‌پذیر نیست');
      }

      if (currentUser.role === Role.STUDENT) {
        const studentProfileId = currentUser.studentProfile?.id;
        const isEnrolled = await this.prisma.enrollment.findFirst({
          where: {
            classId: assignment.classId,
            studentId: studentProfileId,
          },
        });
        if (!isEnrolled) {
          throw new ForbiddenException('شما عضو این کلاس نیستید');
        }

        assignment.submissions = assignment.submissions.filter(
          (s) => s.studentId === studentProfileId,
        );
      }
    }

    return assignment;
  }

  async submit(
    assignmentId: string,
    studentProfileId: string,
    dto: SubmitAssignmentDto,
    currentUser?: any,
  ) {
    const assignment = await this.prisma.assignment.findUnique({
      where: { id: assignmentId },
      include: { class: true },
    });
    if (!assignment) {
      throw new NotFoundException('تکلیف مورد نظر یافت نشد');
    }

    if (currentUser && currentUser.role !== Role.SUPER_ADMIN) {
      if (currentUser.schoolId && assignment.class.schoolId !== currentUser.schoolId) {
        throw new ForbiddenException('دسترسی به تکالیف مدرسه دیگر امکان‌پذیر نیست');
      }
    }

    // Verify enrollment in the class
    const isEnrolled = await this.prisma.enrollment.findFirst({
      where: {
        classId: assignment.classId,
        studentId: studentProfileId,
      },
    });
    if (!isEnrolled) {
      throw new ForbiddenException('شما در کلاس این تکلیف ثبت‌نام نشده‌اید');
    }

    const isLate = assignment.dueDate && new Date() > new Date(assignment.dueDate);
    const submissionStatus = isLate ? AssignmentStatus.LATE : AssignmentStatus.SUBMITTED;

    return this.prisma.assignmentSubmission.upsert({
      where: {
        assignmentId_studentId: {
          assignmentId,
          studentId: studentProfileId,
        },
      },
      create: {
        assignmentId,
        studentId: studentProfileId,
        content: dto.content,
        fileUrl: dto.fileUrl,
        status: submissionStatus,
      },
      update: {
        content: dto.content,
        fileUrl: dto.fileUrl,
        status: submissionStatus,
        submittedAt: new Date(),
      },
      include: {
        student: { include: { user: { select: SAFE_USER_SELECT } } },
      },
    });
  }

  async gradeSubmission(submissionId: string, dto: GradeSubmissionDto, user?: any) {
    const submission = await this.prisma.assignmentSubmission.findUnique({
      where: { id: submissionId },
      include: {
        assignment: { include: { class: true } },
      },
    });
    if (!submission) {
      throw new NotFoundException('پاسخ تکلیف یافت نشد');
    }

    if (user && user.role !== Role.SUPER_ADMIN) {
      if (user.schoolId && submission.assignment.class.schoolId !== user.schoolId) {
        throw new ForbiddenException('دسترسی به پاسخ‌های تکالیف مدرسه دیگر امکان‌پذیر نیست');
      }

      if (user.role === Role.TEACHER) {
        const teacherProfileId = user.teacherProfile?.id;
        if (!teacherProfileId || submission.assignment.teacherId !== teacherProfileId) {
          throw new ForbiddenException('شما اجازه ثبت نمره یا نظر روی تکالیف دبیر دیگر را ندارید');
        }
      }
    }

    const comment = dto.teacherComment || dto.feedback;

    const updated = await this.prisma.assignmentSubmission.update({
      where: { id: submissionId },
      data: {
        status: dto.status || AssignmentStatus.REVIEWED,
        score: dto.score,
        feedback: comment,
        teacherComment: comment,
      },
    });

    await this.auditLogService.log({
      actorUserId: user?.id || null,
      schoolId: user?.schoolId || null,
      action: AuditAction.UPDATE,
      resource: AuditResource.SUBMISSION,
      resourceId: submissionId,
      success: true,
      metadata: { score: dto.score, status: updated.status },
    });

    return updated;
  }

  async update(id: string, dto: UpdateAssignmentDto, user?: any) {
    const assignment = await this.prisma.assignment.findUnique({
      where: { id },
      include: {
        class: true,
        _count: { select: { submissions: true } },
      },
    });

    if (!assignment) {
      throw new NotFoundException('تکلیف مورد نظر یافت نشد');
    }

    if (user && user.role !== Role.SUPER_ADMIN) {
      if (user.schoolId && assignment.class.schoolId !== user.schoolId) {
        throw new ForbiddenException('دسترسی به تکالیف مدرسه دیگر امکان‌پذیر نیست');
      }
      if (user.role === Role.TEACHER) {
        const teacherProfileId = user.teacherProfile?.id;
        if (!teacherProfileId || assignment.teacherId !== teacherProfileId) {
          throw new ForbiddenException('شما فقط مجاز به ویرایش تکالیف خود هستید');
        }
      }
    }

    if (assignment._count.submissions > 0) {
      if (dto.classId && dto.classId !== assignment.classId) {
        throw new ForbiddenException('به دلیل وجود پاسخ‌های ارسالی برای این تکلیف، امکان تغییر کلاس وجود ندارد');
      }
      if (dto.courseId && dto.courseId !== assignment.courseId) {
        throw new ForbiddenException('به دلیل وجود پاسخ‌های ارسالی برای این تکلیف، امکان تغییر درس وجود ندارد');
      }
    }

    const updated = await this.prisma.assignment.update({
      where: { id },
      data: {
        title: dto.title,
        description: dto.description,
        dueDate: dto.dueDate ? new Date(dto.dueDate) : undefined,
        status: dto.status,
        classId: dto.classId,
        courseId: dto.courseId,
        workspaceId: dto.workspaceId !== undefined ? dto.workspaceId : undefined,
        lessonId: dto.lessonId !== undefined ? dto.lessonId : undefined,
      },
      include: {
        class: true,
        course: true,
        teacher: { include: { user: { select: SAFE_USER_SELECT } } },
      },
    });

    await this.auditLogService.log({
      actorUserId: user?.id || null,
      schoolId: assignment.class.schoolId,
      action: AuditAction.UPDATE,
      resource: AuditResource.ASSIGNMENT,
      resourceId: updated.id,
      success: true,
      metadata: { updatedFields: Object.keys(dto) },
    });

    return updated;
  }

  async delete(id: string, user?: any) {
    const assignment = await this.prisma.assignment.findUnique({
      where: { id },
      include: {
        class: true,
        _count: { select: { submissions: true } },
      },
    });

    if (!assignment) {
      throw new NotFoundException('تکلیف مورد نظر یافت نشد');
    }

    if (user && user.role !== Role.SUPER_ADMIN) {
      if (user.schoolId && assignment.class.schoolId !== user.schoolId) {
        throw new ForbiddenException('دسترسی به تکالیف مدرسه دیگر امکان‌پذیر نیست');
      }
      if (user.role === Role.TEACHER) {
        const teacherProfileId = user.teacherProfile?.id;
        if (!teacherProfileId || assignment.teacherId !== teacherProfileId) {
          throw new ForbiddenException('شما فقط مجاز به حذف تکالیف خود هستید');
        }
      }
    }

    if (assignment._count.submissions > 0) {
      const updated = await this.prisma.assignment.update({
        where: { id },
        data: { status: 'ARCHIVED' },
      });

      await this.auditLogService.log({
        actorUserId: user?.id || null,
        schoolId: assignment.class.schoolId,
        action: AuditAction.DEACTIVATE,
        resource: AuditResource.ASSIGNMENT,
        resourceId: id,
        success: true,
        metadata: { title: assignment.title, reason: 'archived_due_to_submissions' },
      });

      return {
        message: 'تکلیف به دلیل وجود پاسخ‌های ارسالی دانش‌آموزان بایگانی شد',
        archived: true,
        assignment: updated,
      };
    } else {
      await this.prisma.assignment.delete({ where: { id } });

      await this.auditLogService.log({
        actorUserId: user?.id || null,
        schoolId: assignment.class.schoolId,
        action: AuditAction.DELETE,
        resource: AuditResource.ASSIGNMENT,
        resourceId: id,
        success: true,
        metadata: { title: assignment.title },
      });

      return {
        message: 'تکلیف با موفقیت حذف شد',
        deleted: true,
      };
    }
  }

  async bulkDeleteAssignments(ids: string[], user: any) {
    if (!ids || ids.length === 0) {
      throw new BadRequestException('حداقل یک شناسه باید ارسال شود');
    }
    const uniqueIds = Array.from(new Set(ids));

    const assignments = await this.prisma.assignment.findMany({
      where: { id: { in: uniqueIds } },
      include: {
        class: true,
        _count: { select: { submissions: true } },
      },
    });

    if (assignments.length !== uniqueIds.length) {
      throw new NotFoundException('یک یا چند تکلیف انتخاب‌شده در سامانه یافت نشد');
    }

    if (user && user.role !== Role.SUPER_ADMIN) {
      if (user.schoolId) {
        const outOfScope = assignments.some((a) => a.class.schoolId !== user.schoolId);
        if (outOfScope) {
          throw new ForbiddenException('عملیات گروهی لغو شد: شما مجاز به دستکاری تکالیف مدرسه دیگر نیستید');
        }
      }
      if (user.role === Role.TEACHER) {
        const teacherProfileId = user.teacherProfile?.id;
        const notOwned = assignments.some((a) => a.teacherId !== teacherProfileId);
        if (notOwned) {
          throw new ForbiddenException('شما فقط مجاز به حذف تکالیف ایجادشده توسط خود هستید');
        }
      }
    }

    const toArchiveIds: string[] = [];
    const toHardDeleteIds: string[] = [];

    for (const a of assignments) {
      if (a._count.submissions > 0) {
        toArchiveIds.push(a.id);
      } else {
        toHardDeleteIds.push(a.id);
      }
    }

    await this.prisma.$transaction(async (tx) => {
      if (toArchiveIds.length > 0) {
        await tx.assignment.updateMany({
          where: { id: { in: toArchiveIds } },
          data: { status: 'ARCHIVED' },
        });
      }
      if (toHardDeleteIds.length > 0) {
        await tx.assignment.deleteMany({
          where: { id: { in: toHardDeleteIds } },
        });
      }
    });

    const schoolId = assignments[0]?.class.schoolId || user?.schoolId || null;

    await this.auditLogService.log({
      actorUserId: user?.id || null,
      schoolId,
      action: toHardDeleteIds.length > 0 ? AuditAction.DELETE : AuditAction.DEACTIVATE,
      resource: AuditResource.ASSIGNMENT,
      resourceId: uniqueIds[0],
      success: true,
      metadata: {
        bulk: true,
        total: uniqueIds.length,
        archivedCount: toArchiveIds.length,
        deletedCount: toHardDeleteIds.length,
        assignmentIds: uniqueIds,
      },
    });

    return {
      success: true,
      total: uniqueIds.length,
      archivedCount: toArchiveIds.length,
      deletedCount: toHardDeleteIds.length,
      message: `عملیات گروهی با موفقیت انجام شد: ${toHardDeleteIds.length} تکلیف حذف و ${toArchiveIds.length} تکلیف دارای پاسخ بایگانی شدند.`,
    };
  }
}

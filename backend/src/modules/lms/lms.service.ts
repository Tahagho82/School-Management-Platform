import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { AuditLogService } from '../audit-logs/audit-logs.service';
import { Role, AuditAction, AuditResource, MaterialType } from '@prisma/client';
import { SAFE_USER_SELECT } from '../../common/utils/user-select.util';
import { parsePagination, paginateResponse } from '../../common/utils/pagination.util';
import { CreateWorkspaceDto } from './dto/create-workspace.dto';
import { UpdateWorkspaceDto } from './dto/update-workspace.dto';
import { CreateModuleDto } from './dto/create-module.dto';
import { UpdateModuleDto } from './dto/update-module.dto';
import { CreateLessonDto } from './dto/create-lesson.dto';
import { UpdateLessonDto } from './dto/update-lesson.dto';
import { CreateMaterialDto } from './dto/create-material.dto';
import { UpdateMaterialDto } from './dto/update-material.dto';

@Injectable()
export class LmsService {
  constructor(
    private prisma: PrismaService,
    private auditLogService: AuditLogService,
  ) {}

  // -------------------------------------------------------------
  // Helpers
  // -------------------------------------------------------------

  private verifyTenantAccess(schoolId: string, user: any) {
    if (user.role === Role.SUPER_ADMIN) return;
    if (user.schoolId && user.schoolId !== schoolId) {
      throw new ForbiddenException('دسترسی به اطلاعات مدرسه دیگر امکان‌پذیر نیست');
    }
  }

  private async verifyTeacherWorkspaceOwnership(workspaceId: string, user: any) {
    const workspace = await this.prisma.lmsWorkspace.findUnique({
      where: { id: workspaceId },
      include: { class: true },
    });

    if (!workspace) {
      throw new NotFoundException('فضای آموزشی مورد نظر یافت نشد');
    }

    this.verifyTenantAccess(workspace.schoolId, user);

    if (user.role === Role.SUPER_ADMIN || user.role === Role.SCHOOL_ADMIN) {
      return workspace;
    }

    if (user.role === Role.TEACHER) {
      const teacherProfileId = user.teacherProfile?.id;
      if (!teacherProfileId || workspace.teacherId !== teacherProfileId) {
        throw new ForbiddenException('شما فقط مجاز به مدیریت فضای آموزشی اختصاصی خود هستید');
      }
      return workspace;
    }

    throw new ForbiddenException('دسترسی غیرمجاز');
  }

  // -------------------------------------------------------------
  // Workspaces
  // -------------------------------------------------------------

  async listWorkspaces(user: any, query: any) {
    const { page, limit, skip, isPaginated } = parsePagination({
      page: query.page,
      limit: query.limit,
    });
    const search = query.search?.trim();

    const where: any = {};

    if (user.role !== Role.SUPER_ADMIN) {
      where.schoolId = user.schoolId;
    } else if (query.schoolId) {
      where.schoolId = query.schoolId;
    }

    if (query.classId) {
      where.classId = query.classId;
    }

    if (query.courseId) {
      where.courseId = query.courseId;
    }

    if (user.role === Role.TEACHER) {
      const teacherProfileId = user.teacherProfile?.id;
      if (!teacherProfileId) {
        return paginateResponse([], 0, page, limit, isPaginated);
      }
      where.teacherId = teacherProfileId;
    } else if (user.role === Role.STUDENT) {
      const studentProfileId = user.studentProfile?.id;
      if (!studentProfileId) {
        return paginateResponse([], 0, page, limit, isPaginated);
      }
      // Get student's enrolled classes
      const enrollments = await this.prisma.enrollment.findMany({
        where: {
          studentId: studentProfileId,
          class: { schoolId: user.schoolId },
        },
        select: { classId: true },
      });
      const classIds = enrollments.map((e) => e.classId);
      where.classId = { in: classIds };
      where.isPublished = true;
    } else if (user.role === Role.PARENT) {
      let parentProfileId = user.parentProfile?.id;
      if (!parentProfileId) {
        const p = await this.prisma.parentProfile.findUnique({
          where: { userId: user.id },
        });
        parentProfileId = p?.id;
      }
      if (!parentProfileId) {
        return paginateResponse([], 0, page, limit, isPaginated);
      }
      const parentStudents = await this.prisma.parentStudent.findMany({
        where: { parentId: parentProfileId },
        include: {
          student: {
            include: {
              enrollments: { select: { classId: true } },
            },
          },
        },
      });

      const classIds = [
        ...new Set(
          parentStudents.flatMap((ps) => ps.student.enrollments.map((e) => e.classId)),
        ),
      ];

      where.classId = { in: classIds };
      where.isPublished = true;
    }

    if (search) {
      where.OR = [
        { course: { name: { contains: search, mode: 'insensitive' } } },
        { class: { name: { contains: search, mode: 'insensitive' } } },
      ];
    }

    const [total, workspaces] = await Promise.all([
      this.prisma.lmsWorkspace.count({ where }),
      this.prisma.lmsWorkspace.findMany({
        where,
        include: {
          course: true,
          class: {
            include: {
              gradeRef: true,
              majorRef: true,
              academicYearRef: true,
              termRef: true,
            },
          },
          teacher: {
            include: {
              user: { select: SAFE_USER_SELECT },
            },
          },
          _count: {
            select: {
              modules: true,
              assignments: true,
            },
          },
        },
        orderBy: { updatedAt: 'desc' },
        skip: isPaginated ? skip : undefined,
        take: isPaginated ? limit : undefined,
      }),
    ]);

    return paginateResponse(workspaces, total, page, limit, isPaginated);
  }

  async getWorkspace(id: string, user: any) {
    const workspace = await this.prisma.lmsWorkspace.findUnique({
      where: { id },
      include: {
        school: true,
        course: true,
        class: {
          include: {
            gradeRef: true,
            majorRef: true,
            academicYearRef: true,
            termRef: true,
          },
        },
        teacher: {
          include: {
            user: { select: SAFE_USER_SELECT },
          },
        },
        modules: {
          orderBy: { orderIndex: 'asc' },
          include: {
            lessons: {
              orderBy: { orderIndex: 'asc' },
              include: {
                materials: {
                  orderBy: { orderIndex: 'asc' },
                  include: { media: true },
                },
                assignments: {
                  include: {
                    submissions: {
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
              },
            },
          },
        },
        assignments: {
          include: {
            submissions: {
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
      },
    });

    if (!workspace) {
      throw new NotFoundException('فضای آموزشی مورد نظر یافت نشد');
    }

    this.verifyTenantAccess(workspace.schoolId, user);

    const isTeacherOwner =
      user.role === Role.TEACHER && workspace.teacherId === user.teacherProfile?.id;
    const isStaff = user.role === Role.SUPER_ADMIN || user.role === Role.SCHOOL_ADMIN || isTeacherOwner;

    // Student & Parent access checks and filtering
    if (user.role === Role.STUDENT) {
      const studentProfileId = user.studentProfile?.id;
      if (!studentProfileId) {
        throw new ForbiddenException('پروفایل دانش‌آموز یافت نشد');
      }

      // Check enrollment
      const enrolled = await this.prisma.enrollment.findFirst({
        where: {
          classId: workspace.classId,
          studentId: studentProfileId,
          class: { schoolId: user.schoolId },
        },
      });

      if (!enrolled) {
        throw new ForbiddenException('شما عضو این کلاس نیستید');
      }

      if (!workspace.isPublished) {
        throw new ForbiddenException('فضای آموزشی هنوز برای دانش‌آموزان منتشر نشده است');
      }

      const result: any = workspace;

      // Filter unpublished modules and lessons
      result.modules = result.modules
        .filter((m: any) => m.isPublished)
        .map((m: any) => ({
          ...m,
          lessons: m.lessons.filter((l: any) => l.isPublished).map((l: any) => ({
            ...l,
            assignments: l.assignments
              .filter((a: any) => a.status === 'PUBLISHED')
              .map((a: any) => ({
                ...a,
                submissions: a.submissions.filter((s: any) => s.studentId === studentProfileId),
              })),
          })),
        }));

      result.assignments = result.assignments
        .filter((a: any) => a.status === 'PUBLISHED')
        .map((a: any) => ({
          ...a,
          submissions: a.submissions.filter((s: any) => s.studentId === studentProfileId),
        }));

      return result;
    } else if (user.role === Role.PARENT) {
      let parentProfileId = user.parentProfile?.id;
      if (!parentProfileId) {
        const p = await this.prisma.parentProfile.findUnique({
          where: { userId: user.id },
        });
        parentProfileId = p?.id;
      }
      if (!parentProfileId) {
        throw new ForbiddenException('پروفایل اولیا یافت نشد');
      }

      const parentStudent = await this.prisma.parentStudent.findFirst({
        where: {
          parentId: parentProfileId,
          student: {
            enrollments: {
              some: { classId: workspace.classId },
            },
          },
        },
        include: {
          student: true,
        },
      });

      if (!parentStudent) {
        throw new ForbiddenException('فرزند شما در این کلاس ثبت‌نام نشده است');
      }

      if (!workspace.isPublished) {
        throw new ForbiddenException('فضای آموزشی هنوز منتشر نشده است');
      }

      const childStudentId = parentStudent.studentId;
      const result: any = workspace;

      result.modules = result.modules
        .filter((m: any) => m.isPublished)
        .map((m: any) => ({
          ...m,
          lessons: m.lessons.filter((l: any) => l.isPublished).map((l: any) => ({
            ...l,
            assignments: l.assignments
              .filter((a: any) => a.status === 'PUBLISHED')
              .map((a: any) => ({
                ...a,
                submissions: a.submissions.filter((s: any) => s.studentId === childStudentId),
              })),
          })),
        }));

      result.assignments = result.assignments
        .filter((a: any) => a.status === 'PUBLISHED')
        .map((a: any) => ({
          ...a,
          submissions: a.submissions.filter((s: any) => s.studentId === childStudentId),
        }));

      return result;
    } else if (user.role === Role.TEACHER && !isTeacherOwner) {
      throw new ForbiddenException('شما به این فضای آموزشی دسترسی ندارید');
    }

    return workspace;
  }

  async initOrGetWorkspace(dto: CreateWorkspaceDto, user: any) {
    let teacherProfileId: string;

    if (user.role === Role.TEACHER) {
      teacherProfileId = user.teacherProfile?.id;
      if (!teacherProfileId) {
        throw new ForbiddenException('پروفایل معلم یافت نشد');
      }
    } else if (user.role === Role.SUPER_ADMIN || user.role === Role.SCHOOL_ADMIN) {
      // Find assigned teacher for this class and course
      const assignment = await this.prisma.classTeacher.findFirst({
        where: {
          classId: dto.classId,
          courseId: dto.courseId,
        },
      });

      if (assignment) {
        teacherProfileId = assignment.teacherId;
      } else {
        const cls = await this.prisma.class.findUnique({
          where: { id: dto.classId },
        });
        if (cls?.teacherId) {
          teacherProfileId = cls.teacherId;
        } else {
          throw new BadRequestException('هیچ دبیری برای این درس و کلاس تعیین نشده است');
        }
      }
    } else {
      throw new ForbiddenException('فقط معلمان و مدیران مجاز به ایجاد فضای آموزشی هستند');
    }

    const classObj = await this.prisma.class.findUnique({
      where: { id: dto.classId },
      include: { classTeachers: true },
    });

    if (!classObj) {
      throw new NotFoundException('کلاس مورد نظر یافت نشد');
    }

    this.verifyTenantAccess(classObj.schoolId, user);

    // Verify teacher assignment if current user is teacher
    if (user.role === Role.TEACHER) {
      const isAssigned =
        classObj.teacherId === teacherProfileId ||
        classObj.classTeachers.some(
          (ct) => ct.teacherId === teacherProfileId && (!ct.courseId || ct.courseId === dto.courseId),
        );

      if (!isAssigned) {
        throw new ForbiddenException('شما به عنوان دبیر این درس در این کلاس تعیین نشده‌اید');
      }
    }

    const courseObj = await this.prisma.course.findUnique({
      where: { id: dto.courseId },
    });

    if (!courseObj) {
      throw new NotFoundException('درس مورد نظر یافت نشد');
    }

    // Check if workspace already exists
    let workspace = await this.prisma.lmsWorkspace.findUnique({
      where: {
        classId_courseId_teacherId: {
          classId: dto.classId,
          courseId: dto.courseId,
          teacherId: teacherProfileId,
        },
      },
      include: {
        course: true,
        class: true,
        teacher: { include: { user: { select: SAFE_USER_SELECT } } },
      },
    });

    if (!workspace) {
      workspace = await this.prisma.lmsWorkspace.create({
        data: {
          schoolId: classObj.schoolId,
          classId: dto.classId,
          courseId: dto.courseId,
          teacherId: teacherProfileId,
          title: `فضای یادگیری ${courseObj.name}`,
          description: dto.description || `فضای یادگیری درس ${courseObj.name} - کلاس ${classObj.name}`,
          syllabus: dto.syllabus,
          isPublished: dto.isPublished !== undefined ? dto.isPublished : true,
        },
        include: {
          course: true,
          class: true,
          teacher: { include: { user: { select: SAFE_USER_SELECT } } },
        },
      });

      await this.auditLogService.log({
        actorUserId: user.id,
        schoolId: classObj.schoolId,
        action: AuditAction.CREATE,
        resource: AuditResource.LMS_WORKSPACE,
        resourceId: workspace.id,
        success: true,
        metadata: { classId: dto.classId, courseId: dto.courseId, teacherId: teacherProfileId },
      });
    }

    return workspace;
  }

  async updateWorkspace(id: string, dto: UpdateWorkspaceDto, user: any) {
    const workspace = await this.verifyTeacherWorkspaceOwnership(id, user);

    const updated = await this.prisma.lmsWorkspace.update({
      where: { id },
      data: {
        description: dto.description,
        syllabus: dto.syllabus,
        isPublished: dto.isPublished,
      },
      include: {
        course: true,
        class: true,
      },
    });

    await this.auditLogService.log({
      actorUserId: user.id,
      schoolId: workspace.schoolId,
      action: AuditAction.UPDATE,
      resource: AuditResource.LMS_WORKSPACE,
      resourceId: id,
      success: true,
      metadata: { dto },
    });

    return updated;
  }

  async deleteWorkspace(id: string, user: any) {
    const workspace = await this.verifyTeacherWorkspaceOwnership(id, user);

    // Check if assignments have student submissions
    const submissionCount = await this.prisma.assignmentSubmission.count({
      where: {
        assignment: { workspaceId: id },
      },
    });

    if (submissionCount > 0) {
      throw new BadRequestException(
        'به دلیل وجود پاسخ‌های ثبت‌شده دانش‌آموزان در این فضای آموزشی، جهت حفظ سوابق آموزشی حذف آن امکان‌پذیر نیست. می‌توانید آن را از حالت انتشار خارج کنید.',
      );
    }

    await this.prisma.lmsWorkspace.delete({
      where: { id },
    });

    await this.auditLogService.log({
      actorUserId: user.id,
      schoolId: workspace.schoolId,
      action: AuditAction.DELETE,
      resource: AuditResource.LMS_WORKSPACE,
      resourceId: id,
      success: true,
    });

    return { message: 'فضای آموزشی با موفقیت حذف شد' };
  }

  // -------------------------------------------------------------
  // Modules
  // -------------------------------------------------------------

  async createModule(dto: CreateModuleDto, user: any) {
    const workspace = await this.verifyTeacherWorkspaceOwnership(dto.workspaceId, user);

    let orderIndex = dto.orderIndex;
    if (orderIndex === undefined) {
      const maxOrder = await this.prisma.lmsModule.aggregate({
        where: { workspaceId: dto.workspaceId },
        _max: { orderIndex: true },
      });
      orderIndex = (maxOrder._max.orderIndex ?? -1) + 1;
    }

    const moduleObj = await this.prisma.lmsModule.create({
      data: {
        workspaceId: dto.workspaceId,
        title: dto.title,
        description: dto.description,
        orderIndex,
        isPublished: dto.isPublished !== undefined ? dto.isPublished : true,
      },
      include: {
        lessons: true,
      },
    });

    await this.auditLogService.log({
      actorUserId: user.id,
      schoolId: workspace.schoolId,
      action: AuditAction.CREATE,
      resource: AuditResource.LMS_MODULE,
      resourceId: moduleObj.id,
      success: true,
      metadata: { workspaceId: dto.workspaceId, title: dto.title },
    });

    return moduleObj;
  }

  async updateModule(id: string, dto: UpdateModuleDto, user: any) {
    const existing = await this.prisma.lmsModule.findUnique({
      where: { id },
      include: { workspace: true },
    });

    if (!existing) {
      throw new NotFoundException('فصل آموزشی مورد نظر یافت نشد');
    }

    await this.verifyTeacherWorkspaceOwnership(existing.workspaceId, user);

    const updated = await this.prisma.lmsModule.update({
      where: { id },
      data: {
        title: dto.title,
        description: dto.description,
        orderIndex: dto.orderIndex,
        isPublished: dto.isPublished,
      },
    });

    await this.auditLogService.log({
      actorUserId: user.id,
      schoolId: existing.workspace.schoolId,
      action: AuditAction.UPDATE,
      resource: AuditResource.LMS_MODULE,
      resourceId: id,
      success: true,
    });

    return updated;
  }

  async deleteModule(id: string, user: any) {
    const existing = await this.prisma.lmsModule.findUnique({
      where: { id },
      include: { workspace: true },
    });

    if (!existing) {
      throw new NotFoundException('فصل آموزشی مورد نظر یافت نشد');
    }

    await this.verifyTeacherWorkspaceOwnership(existing.workspaceId, user);

    await this.prisma.lmsModule.delete({
      where: { id },
    });

    await this.auditLogService.log({
      actorUserId: user.id,
      schoolId: existing.workspace.schoolId,
      action: AuditAction.DELETE,
      resource: AuditResource.LMS_MODULE,
      resourceId: id,
      success: true,
    });

    return { message: 'فصل آموزشی با موفقیت حذف شد' };
  }

  // -------------------------------------------------------------
  // Lessons
  // -------------------------------------------------------------

  async createLesson(dto: CreateLessonDto, user: any) {
    const moduleObj = await this.prisma.lmsModule.findUnique({
      where: { id: dto.moduleId },
      include: { workspace: true },
    });

    if (!moduleObj) {
      throw new NotFoundException('فصل آموزشی مورد نظر یافت نشد');
    }

    await this.verifyTeacherWorkspaceOwnership(moduleObj.workspaceId, user);

    let orderIndex = dto.orderIndex;
    if (orderIndex === undefined) {
      const maxOrder = await this.prisma.lmsLesson.aggregate({
        where: { moduleId: dto.moduleId },
        _max: { orderIndex: true },
      });
      orderIndex = (maxOrder._max.orderIndex ?? -1) + 1;
    }

    const lesson = await this.prisma.lmsLesson.create({
      data: {
        moduleId: dto.moduleId,
        title: dto.title,
        content: dto.content,
        orderIndex,
        isPublished: dto.isPublished !== undefined ? dto.isPublished : true,
      },
      include: {
        materials: true,
        assignments: true,
      },
    });

    await this.auditLogService.log({
      actorUserId: user.id,
      schoolId: moduleObj.workspace.schoolId,
      action: AuditAction.CREATE,
      resource: AuditResource.LMS_LESSON,
      resourceId: lesson.id,
      success: true,
      metadata: { moduleId: dto.moduleId, title: dto.title },
    });

    return lesson;
  }

  async updateLesson(id: string, dto: UpdateLessonDto, user: any) {
    const existing = await this.prisma.lmsLesson.findUnique({
      where: { id },
      include: { module: { include: { workspace: true } } },
    });

    if (!existing) {
      throw new NotFoundException('جلسه آموزشی مورد نظر یافت نشد');
    }

    await this.verifyTeacherWorkspaceOwnership(existing.module.workspaceId, user);

    const updated = await this.prisma.lmsLesson.update({
      where: { id },
      data: {
        title: dto.title,
        content: dto.content,
        orderIndex: dto.orderIndex,
        isPublished: dto.isPublished,
      },
    });

    await this.auditLogService.log({
      actorUserId: user.id,
      schoolId: existing.module.workspace.schoolId,
      action: AuditAction.UPDATE,
      resource: AuditResource.LMS_LESSON,
      resourceId: id,
      success: true,
    });

    return updated;
  }

  async deleteLesson(id: string, user: any) {
    const existing = await this.prisma.lmsLesson.findUnique({
      where: { id },
      include: { module: { include: { workspace: true } } },
    });

    if (!existing) {
      throw new NotFoundException('جلسه آموزشی مورد نظر یافت نشد');
    }

    await this.verifyTeacherWorkspaceOwnership(existing.module.workspaceId, user);

    await this.prisma.lmsLesson.delete({
      where: { id },
    });

    await this.auditLogService.log({
      actorUserId: user.id,
      schoolId: existing.module.workspace.schoolId,
      action: AuditAction.DELETE,
      resource: AuditResource.LMS_LESSON,
      resourceId: id,
      success: true,
    });

    return { message: 'جلسه آموزشی با موفقیت حذف شد' };
  }

  // -------------------------------------------------------------
  // Materials
  // -------------------------------------------------------------

  async createMaterial(dto: CreateMaterialDto, user: any) {
    const lesson = await this.prisma.lmsLesson.findUnique({
      where: { id: dto.lessonId },
      include: { module: { include: { workspace: true } } },
    });

    if (!lesson) {
      throw new NotFoundException('جلسه آموزشی مورد نظر یافت نشد');
    }

    const workspace = await this.verifyTeacherWorkspaceOwnership(lesson.module.workspaceId, user);

    if (dto.mediaId) {
      const media = await this.prisma.media.findUnique({
        where: { id: dto.mediaId },
      });
      if (!media) {
        throw new NotFoundException('فایل رسانه مورد نظر یافت نشد');
      }
      if (media.schoolId && media.schoolId !== workspace.schoolId) {
        throw new ForbiddenException('فایل انتخاب شده متعلق به مدرسه دیگری است');
      }
    }

    let orderIndex = dto.orderIndex;
    if (orderIndex === undefined) {
      const maxOrder = await this.prisma.lmsMaterial.aggregate({
        where: { lessonId: dto.lessonId },
        _max: { orderIndex: true },
      });
      orderIndex = (maxOrder._max.orderIndex ?? -1) + 1;
    }

    const material = await this.prisma.lmsMaterial.create({
      data: {
        lessonId: dto.lessonId,
        title: dto.title,
        type: dto.type,
        content: dto.content,
        url: dto.url,
        mediaId: dto.mediaId,
        orderIndex,
      },
      include: {
        media: true,
      },
    });

    await this.auditLogService.log({
      actorUserId: user.id,
      schoolId: workspace.schoolId,
      action: AuditAction.CREATE,
      resource: AuditResource.LMS_MATERIAL,
      resourceId: material.id,
      success: true,
      metadata: { lessonId: dto.lessonId, title: dto.title, type: dto.type },
    });

    return material;
  }

  async updateMaterial(id: string, dto: UpdateMaterialDto, user: any) {
    const existing = await this.prisma.lmsMaterial.findUnique({
      where: { id },
      include: { lesson: { include: { module: { include: { workspace: true } } } } },
    });

    if (!existing) {
      throw new NotFoundException('محتوای آموزشی مورد نظر یافت نشد');
    }

    const workspace = await this.verifyTeacherWorkspaceOwnership(
      existing.lesson.module.workspaceId,
      user,
    );

    if (dto.mediaId) {
      const media = await this.prisma.media.findUnique({
        where: { id: dto.mediaId },
      });
      if (!media) {
        throw new NotFoundException('فایل رسانه مورد نظر یافت نشد');
      }
      if (media.schoolId && media.schoolId !== workspace.schoolId) {
        throw new ForbiddenException('فایل انتخاب شده متعلق به مدرسه دیگری است');
      }
    }

    const updated = await this.prisma.lmsMaterial.update({
      where: { id },
      data: {
        title: dto.title,
        type: dto.type,
        content: dto.content,
        url: dto.url,
        mediaId: dto.mediaId,
        orderIndex: dto.orderIndex,
      },
      include: { media: true },
    });

    await this.auditLogService.log({
      actorUserId: user.id,
      schoolId: workspace.schoolId,
      action: AuditAction.UPDATE,
      resource: AuditResource.LMS_MATERIAL,
      resourceId: id,
      success: true,
    });

    return updated;
  }

  async deleteMaterial(id: string, user: any) {
    const existing = await this.prisma.lmsMaterial.findUnique({
      where: { id },
      include: { lesson: { include: { module: { include: { workspace: true } } } } },
    });

    if (!existing) {
      throw new NotFoundException('محتوای آموزشی مورد نظر یافت نشد');
    }

    const workspace = await this.verifyTeacherWorkspaceOwnership(
      existing.lesson.module.workspaceId,
      user,
    );

    await this.prisma.lmsMaterial.delete({
      where: { id },
    });

    await this.auditLogService.log({
      actorUserId: user.id,
      schoolId: workspace.schoolId,
      action: AuditAction.DELETE,
      resource: AuditResource.LMS_MATERIAL,
      resourceId: id,
      success: true,
    });

    return { message: 'محتوای آموزشی با موفقیت حذف شد' };
  }

  // -------------------------------------------------------------
  // Student Progress & 360 Analytics
  // -------------------------------------------------------------

  async getStudentProgress(workspaceId: string, studentProfileId: string, user: any) {
    const workspace = await this.prisma.lmsWorkspace.findUnique({
      where: { id: workspaceId },
      include: {
        class: true,
        modules: {
          include: {
            lessons: {
              include: {
                materials: true,
                assignments: {
                  include: {
                    submissions: {
                      where: { studentId: studentProfileId },
                    },
                  },
                },
              },
            },
          },
        },
        assignments: {
          include: {
            submissions: {
              where: { studentId: studentProfileId },
            },
          },
        },
      },
    });

    if (!workspace) {
      throw new NotFoundException('فضای آموزشی مورد نظر یافت نشد');
    }

    this.verifyTenantAccess(workspace.schoolId, user);

    const totalLessons = workspace.modules.reduce((acc, m) => acc + m.lessons.length, 0);
    const totalMaterials = workspace.modules.reduce(
      (acc, m) => acc + m.lessons.reduce((lAcc, l) => lAcc + l.materials.length, 0),
      0,
    );

    // All assignments in workspace (both workspace-level and lesson-level)
    const allAssignmentsMap = new Map<string, any>();
    workspace.assignments.forEach((a) => allAssignmentsMap.set(a.id, a));
    workspace.modules.forEach((m) =>
      m.lessons.forEach((l) =>
        l.assignments.forEach((a) => allAssignmentsMap.set(a.id, a)),
      ),
    );

    const allAssignments = Array.from(allAssignmentsMap.values());
    const totalAssignments = allAssignments.length;

    let submittedCount = 0;
    let gradedCount = 0;
    let totalScore = 0;

    allAssignments.forEach((a) => {
      const sub = a.submissions?.[0];
      if (sub) {
        submittedCount++;
        if (sub.score !== null && sub.score !== undefined) {
          gradedCount++;
          totalScore += sub.score;
        }
      }
    });

    const averageScore = gradedCount > 0 ? +(totalScore / gradedCount).toFixed(1) : null;
    const completionRate =
      totalAssignments > 0 ? Math.round((submittedCount / totalAssignments) * 100) : 0;

    return {
      workspaceId,
      studentProfileId,
      totalLessons,
      totalMaterials,
      totalAssignments,
      submittedCount,
      gradedCount,
      averageScore,
      completionRate,
    };
  }
}

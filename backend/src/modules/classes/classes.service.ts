import { Injectable, NotFoundException, ConflictException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { CreateClassDto } from './dto/create-class.dto';
import { UpdateClassDto } from './dto/update-class.dto';
import { UpdateCourseDto } from './dto/update-course.dto';
import { Role, AuditAction, AuditResource } from '@prisma/client';
import { AuditLogService } from '../audit-logs/audit-logs.service';
import { parsePagination, paginateResponse } from '../../common/utils/pagination.util';
import { SAFE_USER_SELECT } from '../../common/utils/user-select.util';

@Injectable()
export class ClassesService {
  constructor(
    private prisma: PrismaService,
    private auditLogService: AuditLogService,
  ) {}

  async create(dto: CreateClassDto, schoolId: string, currentUser?: any) {
    const targetSchoolId = dto.schoolId || schoolId;

    let academicYearStr = dto.academicYear;
    let gradeLevelStr = dto.gradeLevel;
    let majorStr = dto.major;

    if (dto.academicYearId) {
      const year = await this.prisma.academicYear.findUnique({ where: { id: dto.academicYearId } });
      if (!year) throw new NotFoundException('سال تحصیلی مورد نظر یافت نشد');
      if (currentUser && currentUser.role !== Role.SUPER_ADMIN && year.schoolId !== targetSchoolId) {
        throw new ForbiddenException('سال تحصیلی انتخاب شده متعلق به مدرسه شما نیست');
      }
      if (!academicYearStr) academicYearStr = year.code || year.title;
    } else if (!academicYearStr) {
      const currentYear = await this.prisma.academicYear.findFirst({
        where: { schoolId: targetSchoolId, isCurrent: true },
      });
      academicYearStr = currentYear ? currentYear.code : '1403-1404';
    }

    if (dto.gradeId) {
      const grade = await this.prisma.grade.findUnique({ where: { id: dto.gradeId } });
      if (!grade) throw new NotFoundException('پایه تحصیلی مورد نظر یافت نشد');
      if (currentUser && currentUser.role !== Role.SUPER_ADMIN && grade.schoolId !== targetSchoolId) {
        throw new ForbiddenException('پایه تحصیلی انتخاب شده متعلق به مدرسه شما نیست');
      }
      if (!gradeLevelStr) gradeLevelStr = grade.name;
    } else if (!gradeLevelStr) {
      gradeLevelStr = 'دهم';
    }

    if (dto.majorId) {
      const major = await this.prisma.major.findUnique({ where: { id: dto.majorId } });
      if (!major) throw new NotFoundException('رشته تحصیلی مورد نظر یافت نشد');
      if (currentUser && currentUser.role !== Role.SUPER_ADMIN && major.schoolId !== targetSchoolId) {
        throw new ForbiddenException('رشته تحصیلی انتخاب شده متعلق به مدرسه شما نیست');
      }
      if (!majorStr) majorStr = major.name;
    }

    if (dto.termId) {
      const term = await this.prisma.term.findUnique({ where: { id: dto.termId } });
      if (!term) throw new NotFoundException('ترم تحصیلی مورد نظر یافت نشد');
      if (currentUser && currentUser.role !== Role.SUPER_ADMIN && term.schoolId !== targetSchoolId) {
        throw new ForbiddenException('ترم تحصیلی انتخاب شده متعلق به مدرسه شما نیست');
      }
    }

    if (dto.teacherId) {
      const teacher = await this.prisma.teacherProfile.findUnique({ where: { id: dto.teacherId } });
      if (!teacher) throw new NotFoundException('پروفایل دبیر یافت نشد');
      if (currentUser && currentUser.role !== Role.SUPER_ADMIN && teacher.schoolId && teacher.schoolId !== targetSchoolId) {
        throw new ForbiddenException('دبیر انتخاب شده متعلق به مدرسه شما نیست');
      }
    }

    const created = await this.prisma.class.create({
      data: {
        name: dto.name,
        gradeLevel: gradeLevelStr,
        academicYear: academicYearStr,
        major: majorStr,
        schoolId: targetSchoolId,
        teacherId: dto.teacherId,
        academicYearId: dto.academicYearId,
        termId: dto.termId,
        gradeId: dto.gradeId,
        majorId: dto.majorId,
      },
      include: {
        teacher: { include: { user: { select: SAFE_USER_SELECT } } },
        academicYearRef: true,
        gradeRef: true,
        majorRef: true,
        termRef: true,
        _count: { select: { enrollments: true } },
      },
    });

    await this.auditLogService.log({
      actorUserId: currentUser?.id || null,
      schoolId: targetSchoolId,
      action: AuditAction.CREATE,
      resource: AuditResource.CLASS,
      resourceId: created.id,
      success: true,
      metadata: { name: created.name, gradeLevel: created.gradeLevel },
    });

    return created;
  }

  async findAll(
    schoolId?: string,
    teacherProfileId?: string,
    studentProfileId?: string,
    query?: {
      search?: string;
      gradeLevel?: string;
      academicYear?: string;
      page?: number | string;
      limit?: number | string;
      sortBy?: string;
      sortOrder?: 'asc' | 'desc';
    },
  ) {
    const where: any = {};

    if (schoolId) {
      where.schoolId = schoolId;
    }

    if (teacherProfileId) {
      where.OR = [
        { teacherId: teacherProfileId },
        { classTeachers: { some: { teacherId: teacherProfileId } } },
      ];
    }

    if (studentProfileId) {
      where.enrollments = {
        some: { studentId: studentProfileId },
      };
    }

    if (query?.gradeLevel) {
      where.gradeLevel = query.gradeLevel;
    }

    if (query?.academicYear) {
      where.academicYear = query.academicYear;
    }

    if (query?.search) {
      const searchCondition = [
        { name: { contains: query.search, mode: 'insensitive' } },
        { gradeLevel: { contains: query.search, mode: 'insensitive' } },
        { academicYear: { contains: query.search, mode: 'insensitive' } },
      ];
      if (where.OR) {
        where.AND = [{ OR: where.OR }, { OR: searchCondition }];
        delete where.OR;
      } else {
        where.OR = searchCondition;
      }
    }

    const { isPaginated, page, limit, skip } = parsePagination(query || {});

    let orderBy: any = { createdAt: 'desc' };
    if (query?.sortBy) {
      const allowed = ['createdAt', 'name', 'gradeLevel', 'academicYear'];
      if (allowed.includes(query.sortBy)) {
        orderBy = { [query.sortBy]: query.sortOrder === 'asc' ? 'asc' : 'desc' };
      }
    }

    const [total, classes] = await Promise.all([
      isPaginated ? this.prisma.class.count({ where }) : Promise.resolve(0),
      this.prisma.class.findMany({
        where,
        include: {
          teacher: { include: { user: { select: SAFE_USER_SELECT } } },
          classTeachers: {
            include: {
              teacher: { include: { user: { select: SAFE_USER_SELECT } } },
              course: true,
            },
          },
          _count: { select: { enrollments: true, assignments: true } },
          enrollments: {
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

    return paginateResponse(classes, total || classes.length, page, limit, isPaginated);
  }

  async findOne(id: string, user?: any) {
    const classObj = await this.prisma.class.findUnique({
      where: { id },
      include: {
        teacher: { include: { user: { select: SAFE_USER_SELECT } } },
        classTeachers: {
          include: {
            teacher: { include: { user: { select: SAFE_USER_SELECT } } },
            course: true,
          },
        },
        enrollments: {
          include: {
            student: {
              include: {
                user: { select: SAFE_USER_SELECT },
                counselor: { include: { user: { select: SAFE_USER_SELECT } } },
              },
            },
          },
        },
        assignments: {
          include: {
            course: true,
            _count: { select: { submissions: true } },
          },
        },
      },
    });

    if (!classObj) {
      throw new NotFoundException('کلاس مورد نظر یافت نشد');
    }

    if (user && user.role !== Role.SUPER_ADMIN && user.schoolId && classObj.schoolId !== user.schoolId) {
      throw new ForbiddenException('شما اجازه مشاهده اطلاعات کلاس مدرسه دیگری را ندارید');
    }

    return classObj;
  }

  async enrollStudent(classId: string, studentProfileId: string, user?: any) {
    const classObj = await this.prisma.class.findUnique({ where: { id: classId } });
    if (!classObj) {
      throw new NotFoundException('کلاس مورد نظر یافت نشد');
    }

    const student = await this.prisma.studentProfile.findFirst({
      where: {
        OR: [{ id: studentProfileId }, { userId: studentProfileId }],
      },
      include: { user: { select: SAFE_USER_SELECT } },
    });
    if (!student) {
      throw new NotFoundException('پروفایل دانش‌آموز یافت نشد');
    }

    if (user && user.role !== Role.SUPER_ADMIN) {
      if (classObj.schoolId !== user.schoolId) {
        throw new ForbiddenException('این کلاس متعلق به مدرسه شما نیست');
      }
      const studentSchoolId = student.schoolId || student.user.schoolId;
      if (studentSchoolId !== user.schoolId) {
        throw new ForbiddenException('این دانش‌آموز متعلق به مدرسه شما نیست');
      }
    }

    const existing = await this.prisma.enrollment.findUnique({
      where: {
        classId_studentId: {
          classId,
          studentId: student.id,
        },
      },
    });

    if (existing) {
      throw new ConflictException('دانش‌آموز قبلاً در این کلاس ثبت‌نام شده است');
    }

    const enrollment = await this.prisma.enrollment.create({
      data: {
        classId,
        studentId: student.id,
      },
      include: {
        student: { include: { user: { select: SAFE_USER_SELECT } } },
      },
    });

    await this.auditLogService.log({
      actorUserId: user?.id || null,
      schoolId: classObj.schoolId,
      action: AuditAction.ASSIGN,
      resource: AuditResource.ENROLLMENT,
      resourceId: enrollment.id,
      success: true,
      metadata: { classId, studentId: student.id },
    });

    return enrollment;
  }

  async assignTeacher(classId: string, teacherProfileId: string, courseId?: string, user?: any) {
    const classObj = await this.prisma.class.findUnique({ where: { id: classId } });
    if (!classObj) {
      throw new NotFoundException('کلاس مورد نظر یافت نشد');
    }

    const teacher = await this.prisma.teacherProfile.findFirst({
      where: {
        OR: [{ id: teacherProfileId }, { userId: teacherProfileId }],
      },
      include: { user: { select: SAFE_USER_SELECT } },
    });
    if (!teacher) {
      throw new NotFoundException('پروفایل دبیر یافت نشد');
    }

    if (courseId) {
      const course = await this.prisma.course.findUnique({ where: { id: courseId } });
      if (!course) {
        throw new NotFoundException('درس مورد نظر یافت نشد');
      }
      if (user && user.role !== Role.SUPER_ADMIN && course.schoolId !== user.schoolId) {
        throw new ForbiddenException('این درس متعلق به مدرسه شما نیست');
      }
    }

    if (user && user.role !== Role.SUPER_ADMIN) {
      if (classObj.schoolId !== user.schoolId) {
        throw new ForbiddenException('این کلاس متعلق به مدرسه شما نیست');
      }
      const teacherSchoolId = teacher.schoolId || teacher.user.schoolId;
      if (teacherSchoolId !== user.schoolId) {
        throw new ForbiddenException('این دبیر متعلق به مدرسه شما نیست');
      }
    }

    const classTeacher = await this.prisma.classTeacher.create({
      data: {
        classId,
        teacherId: teacher.id,
        courseId,
      },
      include: {
        class: true,
        teacher: { include: { user: { select: SAFE_USER_SELECT } } },
        course: true,
      },
    });

    await this.auditLogService.log({
      actorUserId: user?.id || null,
      schoolId: classObj.schoolId,
      action: AuditAction.ASSIGN,
      resource: AuditResource.TEACHER_ASSIGNMENT,
      resourceId: classTeacher.id,
      success: true,
      metadata: { classId, teacherId: teacher.id, courseId },
    });

    return classTeacher;
  }

  async getCourses(
    schoolId?: string,
    query?: {
      search?: string;
      page?: number | string;
      limit?: number | string;
      sortBy?: string;
      sortOrder?: 'asc' | 'desc';
    },
  ) {
    const where: any = schoolId ? { schoolId } : {};

    if (query?.search) {
      where.OR = [
        { name: { contains: query.search, mode: 'insensitive' } },
        { code: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const { isPaginated, page, limit, skip } = parsePagination(query || {});

    let orderBy: any = { name: 'asc' };
    if (query?.sortBy) {
      const allowed = ['name', 'code', 'createdAt'];
      if (allowed.includes(query.sortBy)) {
        orderBy = { [query.sortBy]: query.sortOrder === 'desc' ? 'desc' : 'asc' };
      }
    }

    const [total, courses] = await Promise.all([
      isPaginated ? this.prisma.course.count({ where }) : Promise.resolve(0),
      this.prisma.course.findMany({
        where,
        include: {
          _count: { select: { assignments: true, classTeachers: true } },
        },
        orderBy,
        skip: isPaginated ? skip : undefined,
        take: isPaginated ? limit : undefined,
      }),
    ]);

    return paginateResponse(courses, total || courses.length, page, limit, isPaginated);
  }

  async createCourse(name: string, code: string, schoolId: string, currentUser?: any) {
    const course = await this.prisma.course.create({
      data: {
        name,
        code,
        schoolId,
      },
    });

    await this.auditLogService.log({
      actorUserId: currentUser?.id || null,
      schoolId,
      action: AuditAction.CREATE,
      resource: AuditResource.COURSE,
      resourceId: course.id,
      success: true,
      metadata: { name: course.name, code: course.code },
    });

    return course;
  }

  async updateClass(id: string, dto: UpdateClassDto, user?: any) {
    const classObj = await this.prisma.class.findUnique({ where: { id } });
    if (!classObj) {
      throw new NotFoundException('کلاس مورد نظر یافت نشد');
    }

    if (user && user.role !== Role.SUPER_ADMIN && classObj.schoolId !== user.schoolId) {
      throw new ForbiddenException('شما اجازه ویرایش کلاس مدرسه دیگری را ندارید');
    }

    let academicYearStr = dto.academicYear;
    let gradeLevelStr = dto.gradeLevel;
    let majorStr = dto.major;

    if (dto.academicYearId) {
      const year = await this.prisma.academicYear.findUnique({ where: { id: dto.academicYearId } });
      if (!year) throw new NotFoundException('سال تحصیلی مورد نظر یافت نشد');
      if (user && user.role !== Role.SUPER_ADMIN && year.schoolId !== classObj.schoolId) {
        throw new ForbiddenException('سال تحصیلی انتخاب شده متعلق به مدرسه شما نیست');
      }
      if (!academicYearStr) academicYearStr = year.code || year.title;
    }

    if (dto.gradeId) {
      const grade = await this.prisma.grade.findUnique({ where: { id: dto.gradeId } });
      if (!grade) throw new NotFoundException('پایه تحصیلی مورد نظر یافت نشد');
      if (user && user.role !== Role.SUPER_ADMIN && grade.schoolId !== classObj.schoolId) {
        throw new ForbiddenException('پایه تحصیلی انتخاب شده متعلق به مدرسه شما نیست');
      }
      if (!gradeLevelStr) gradeLevelStr = grade.name;
    }

    if (dto.majorId) {
      const major = await this.prisma.major.findUnique({ where: { id: dto.majorId } });
      if (!major) throw new NotFoundException('رشته تحصیلی مورد نظر یافت نشد');
      if (user && user.role !== Role.SUPER_ADMIN && major.schoolId !== classObj.schoolId) {
        throw new ForbiddenException('رشته تحصیلی انتخاب شده متعلق به مدرسه شما نیست');
      }
      if (!majorStr) majorStr = major.name;
    }

    if (dto.termId) {
      const term = await this.prisma.term.findUnique({ where: { id: dto.termId } });
      if (!term) throw new NotFoundException('ترم تحصیلی مورد نظر یافت نشد');
      if (user && user.role !== Role.SUPER_ADMIN && term.schoolId !== classObj.schoolId) {
        throw new ForbiddenException('ترم تحصیلی انتخاب شده متعلق به مدرسه شما نیست');
      }
    }

    if (dto.teacherId) {
      const teacher = await this.prisma.teacherProfile.findUnique({
        where: { id: dto.teacherId },
      });
      if (!teacher) {
        throw new NotFoundException('پروفایل دبیر یافت نشد');
      }
      if (user && user.role !== Role.SUPER_ADMIN && teacher.schoolId && teacher.schoolId !== user.schoolId) {
        throw new ForbiddenException('دبیر انتخاب شده متعلق به مدرسه شما نیست');
      }
    }

    const updated = await this.prisma.class.update({
      where: { id },
      data: {
        name: dto.name,
        gradeLevel: gradeLevelStr,
        academicYear: academicYearStr,
        major: majorStr,
        teacherId: dto.teacherId,
        status: dto.status,
        academicYearId: dto.academicYearId,
        termId: dto.termId,
        gradeId: dto.gradeId,
        majorId: dto.majorId,
      },
      include: {
        teacher: { include: { user: { select: SAFE_USER_SELECT } } },
        academicYearRef: true,
        gradeRef: true,
        majorRef: true,
        termRef: true,
        _count: { select: { enrollments: true, assignments: true } },
      },
    });

    await this.auditLogService.log({
      actorUserId: user?.id || null,
      schoolId: classObj.schoolId,
      action: AuditAction.UPDATE,
      resource: AuditResource.CLASS,
      resourceId: updated.id,
      success: true,
      metadata: { updatedFields: Object.keys(dto) },
    });

    return updated;
  }

  async deleteClass(id: string, user?: any) {
    const classObj = await this.prisma.class.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            enrollments: true,
            assignments: true,
            exams: true,
            schedules: true,
            classSessions: true,
          },
        },
      },
    });

    if (!classObj) {
      throw new NotFoundException('کلاس مورد نظر یافت نشد');
    }

    if (user && user.role !== Role.SUPER_ADMIN && classObj.schoolId !== user.schoolId) {
      throw new ForbiddenException('شما اجازه حذف کلاس مدرسه دیگری را ندارید');
    }

    const hasDependencies =
      classObj._count.enrollments > 0 ||
      classObj._count.assignments > 0 ||
      classObj._count.exams > 0 ||
      classObj._count.schedules > 0 ||
      classObj._count.classSessions > 0;

    if (hasDependencies) {
      // Soft-delete / Archive
      const archived = await this.prisma.class.update({
        where: { id },
        data: { status: 'ARCHIVED' },
      });

      await this.auditLogService.log({
        actorUserId: user?.id || null,
        schoolId: classObj.schoolId,
        action: AuditAction.DEACTIVATE,
        resource: AuditResource.CLASS,
        resourceId: id,
        success: true,
        metadata: { name: classObj.name, reason: 'archived_due_to_dependencies' },
      });

      return {
        message: 'کلاس به دلیل داشتن سوابق آموزشی بایگانی شد',
        archived: true,
        class: archived,
      };
    } else {
      // Hard delete empty class
      await this.prisma.classTeacher.deleteMany({ where: { classId: id } });
      await this.prisma.class.delete({ where: { id } });

      await this.auditLogService.log({
        actorUserId: user?.id || null,
        schoolId: classObj.schoolId,
        action: AuditAction.DELETE,
        resource: AuditResource.CLASS,
        resourceId: id,
        success: true,
        metadata: { name: classObj.name },
      });

      return {
        message: 'کلاس با موفقیت حذف شد',
        deleted: true,
      };
    }
  }

  async bulkDeleteClasses(ids: string[], user: any) {
    if (!ids || ids.length === 0) {
      throw new BadRequestException('حداقل یک شناسه برای حذف گروهی باید ارسال شود');
    }
    const uniqueIds = Array.from(new Set(ids));

    const classes = await this.prisma.class.findMany({
      where: { id: { in: uniqueIds } },
      include: {
        _count: {
          select: {
            enrollments: true,
            assignments: true,
            exams: true,
            schedules: true,
            classSessions: true,
          },
        },
      },
    });

    if (classes.length !== uniqueIds.length) {
      throw new NotFoundException('یک یا چند کلاس انتخاب‌شده در سامانه یافت نشد');
    }

    if (user && user.role !== Role.SUPER_ADMIN) {
      const outOfScope = classes.some((c) => c.schoolId !== user.schoolId);
      if (outOfScope) {
        throw new ForbiddenException('عملیات گروهی لغو شد: شما اجازه دستکاری کلاس‌های مدرسه دیگر را ندارید');
      }
    }

    const toArchiveIds: string[] = [];
    const toHardDeleteIds: string[] = [];

    for (const c of classes) {
      const hasDependencies =
        c._count.enrollments > 0 ||
        c._count.assignments > 0 ||
        c._count.exams > 0 ||
        c._count.schedules > 0 ||
        c._count.classSessions > 0;

      if (hasDependencies) {
        toArchiveIds.push(c.id);
      } else {
        toHardDeleteIds.push(c.id);
      }
    }

    await this.prisma.$transaction(async (tx) => {
      if (toArchiveIds.length > 0) {
        await tx.class.updateMany({
          where: { id: { in: toArchiveIds } },
          data: { status: 'ARCHIVED' },
        });
      }

      if (toHardDeleteIds.length > 0) {
        await tx.classTeacher.deleteMany({
          where: { classId: { in: toHardDeleteIds } },
        });
        await tx.class.deleteMany({
          where: { id: { in: toHardDeleteIds } },
        });
      }
    });

    const schoolId = classes[0]?.schoolId || user?.schoolId || null;

    await this.auditLogService.log({
      actorUserId: user?.id || null,
      schoolId,
      action: toHardDeleteIds.length > 0 ? AuditAction.DELETE : AuditAction.DEACTIVATE,
      resource: AuditResource.CLASS,
      resourceId: uniqueIds[0],
      success: true,
      metadata: {
        bulk: true,
        total: uniqueIds.length,
        archivedCount: toArchiveIds.length,
        deletedCount: toHardDeleteIds.length,
        classIds: uniqueIds,
      },
    });

    return {
      success: true,
      count: uniqueIds.length,
      total: uniqueIds.length,
      archivedCount: toArchiveIds.length,
      deletedCount: toHardDeleteIds.length,
      message: `عملیات گروهی با موفقیت انجام شد: ${toHardDeleteIds.length} کلاس حذف و ${toArchiveIds.length} کلاس دارای سابقه بایگانی شدند.`,
    };
  }

  async getCourse(id: string, user?: any) {
    const course = await this.prisma.course.findUnique({
      where: { id },
      include: {
        _count: { select: { assignments: true, classTeachers: true, exams: true, questions: true } },
      },
    });

    if (!course) {
      throw new NotFoundException('درس مورد نظر یافت نشد');
    }

    if (user && user.role !== Role.SUPER_ADMIN && course.schoolId !== user.schoolId) {
      throw new ForbiddenException('شما اجازه دسترسی به درس مدرسه دیگری را ندارید');
    }

    return course;
  }

  async updateCourse(id: string, dto: UpdateCourseDto, user?: any) {
    const course = await this.prisma.course.findUnique({ where: { id } });
    if (!course) {
      throw new NotFoundException('درس مورد نظر یافت نشد');
    }

    if (user && user.role !== Role.SUPER_ADMIN && course.schoolId !== user.schoolId) {
      throw new ForbiddenException('شما اجازه ویرایش درس مدرسه دیگری را ندارید');
    }

    if (dto.code && dto.code !== course.code) {
      const duplicate = await this.prisma.course.findUnique({
        where: {
          schoolId_code: {
            schoolId: course.schoolId,
            code: dto.code,
          },
        },
      });
      if (duplicate) {
        throw new ConflictException('درسی با این کد قبلاً در مدرسه ثبت شده است');
      }
    }

    const updated = await this.prisma.course.update({
      where: { id },
      data: {
        name: dto.name,
        code: dto.code,
        status: dto.status,
      },
    });

    await this.auditLogService.log({
      actorUserId: user?.id || null,
      schoolId: course.schoolId,
      action: AuditAction.UPDATE,
      resource: AuditResource.COURSE,
      resourceId: updated.id,
      success: true,
      metadata: { updatedFields: Object.keys(dto) },
    });

    return updated;
  }

  async deleteCourse(id: string, user?: any) {
    const course = await this.prisma.course.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            assignments: true,
            classTeachers: true,
            exams: true,
            questions: true,
            schedules: true,
            classSessions: true,
            studyPlanItems: true,
          },
        },
      },
    });

    if (!course) {
      throw new NotFoundException('درس مورد نظر یافت نشد');
    }

    if (user && user.role !== Role.SUPER_ADMIN && course.schoolId !== user.schoolId) {
      throw new ForbiddenException('شما اجازه حذف درس مدرسه دیگری را ندارید');
    }

    const hasDependencies =
      course._count.assignments > 0 ||
      course._count.classTeachers > 0 ||
      course._count.exams > 0 ||
      course._count.questions > 0 ||
      course._count.schedules > 0 ||
      course._count.classSessions > 0 ||
      course._count.studyPlanItems > 0;

    if (hasDependencies) {
      const updated = await this.prisma.course.update({
        where: { id },
        data: { status: 'INACTIVE' },
      });

      await this.auditLogService.log({
        actorUserId: user?.id || null,
        schoolId: course.schoolId,
        action: AuditAction.DEACTIVATE,
        resource: AuditResource.COURSE,
        resourceId: id,
        success: true,
        metadata: { name: course.name, reason: 'deactivated_due_to_dependencies' },
      });

      return {
        message: 'درس به دلیل داشتن وابستگی‌های آموزشی غیرفعال شد',
        deactivated: true,
        course: updated,
      };
    } else {
      await this.prisma.course.delete({ where: { id } });

      await this.auditLogService.log({
        actorUserId: user?.id || null,
        schoolId: course.schoolId,
        action: AuditAction.DELETE,
        resource: AuditResource.COURSE,
        resourceId: id,
        success: true,
        metadata: { name: course.name },
      });

      return {
        message: 'درس با موفقیت حذف شد',
        deleted: true,
      };
    }
  }

  async bulkDeleteCourses(ids: string[], user: any) {
    if (!ids || ids.length === 0) {
      throw new BadRequestException('حداقل یک شناسه برای حذف گروهی باید ارسال شود');
    }
    const uniqueIds = Array.from(new Set(ids));

    const courses = await this.prisma.course.findMany({
      where: { id: { in: uniqueIds } },
      include: {
        _count: {
          select: {
            assignments: true,
            classTeachers: true,
            exams: true,
            questions: true,
            schedules: true,
            classSessions: true,
            studyPlanItems: true,
          },
        },
      },
    });

    if (courses.length !== uniqueIds.length) {
      throw new NotFoundException('یک یا چند درس انتخاب‌شده در سامانه یافت نشد');
    }

    if (user && user.role !== Role.SUPER_ADMIN) {
      const outOfScope = courses.some((c) => c.schoolId !== user.schoolId);
      if (outOfScope) {
        throw new ForbiddenException('عملیات گروهی لغو شد: شما اجازه دستکاری دروس مدرسه دیگر را ندارید');
      }
    }

    const toDeactivateIds: string[] = [];
    const toHardDeleteIds: string[] = [];

    for (const c of courses) {
      const hasDependencies =
        c._count.assignments > 0 ||
        c._count.classTeachers > 0 ||
        c._count.exams > 0 ||
        c._count.questions > 0 ||
        c._count.schedules > 0 ||
        c._count.classSessions > 0 ||
        c._count.studyPlanItems > 0;

      if (hasDependencies) {
        toDeactivateIds.push(c.id);
      } else {
        toHardDeleteIds.push(c.id);
      }
    }

    await this.prisma.$transaction(async (tx) => {
      if (toDeactivateIds.length > 0) {
        await tx.course.updateMany({
          where: { id: { in: toDeactivateIds } },
          data: { status: 'INACTIVE' },
        });
      }

      if (toHardDeleteIds.length > 0) {
        await tx.course.deleteMany({
          where: { id: { in: toHardDeleteIds } },
        });
      }
    });

    const schoolId = courses[0]?.schoolId || user?.schoolId || null;

    await this.auditLogService.log({
      actorUserId: user?.id || null,
      schoolId,
      action: toHardDeleteIds.length > 0 ? AuditAction.DELETE : AuditAction.DEACTIVATE,
      resource: AuditResource.COURSE,
      resourceId: uniqueIds[0],
      success: true,
      metadata: {
        bulk: true,
        total: uniqueIds.length,
        deactivatedCount: toDeactivateIds.length,
        deletedCount: toHardDeleteIds.length,
        courseIds: uniqueIds,
      },
    });

    return {
      success: true,
      count: uniqueIds.length,
      total: uniqueIds.length,
      deactivatedCount: toDeactivateIds.length,
      deletedCount: toHardDeleteIds.length,
      message: `عملیات گروهی با موفقیت انجام شد: ${toHardDeleteIds.length} درس حذف و ${toDeactivateIds.length} درس دارای سابقه غیرفعال شدند.`,
    };
  }

  async removeEnrollment(classId: string, studentProfileId: string, user?: any) {
    const classObj = await this.prisma.class.findUnique({ where: { id: classId } });
    if (!classObj) {
      throw new NotFoundException('کلاس مورد نظر یافت نشد');
    }

    if (user && user.role !== Role.SUPER_ADMIN && classObj.schoolId !== user.schoolId) {
      throw new ForbiddenException('این کلاس متعلق به مدرسه شما نیست');
    }

    const student = await this.prisma.studentProfile.findFirst({
      where: {
        OR: [{ id: studentProfileId }, { userId: studentProfileId }],
      },
    });

    if (!student) {
      throw new NotFoundException('پروفایل دانش‌آموز یافت نشد');
    }

    const enrollment = await this.prisma.enrollment.findUnique({
      where: {
        classId_studentId: {
          classId,
          studentId: student.id,
        },
      },
    });

    if (!enrollment) {
      throw new NotFoundException('ثبت‌نام دانش‌آموز در این کلاس یافت نشد');
    }

    await this.prisma.enrollment.delete({
      where: { id: enrollment.id },
    });

    await this.auditLogService.log({
      actorUserId: user?.id || null,
      schoolId: classObj.schoolId,
      action: AuditAction.UNASSIGN,
      resource: AuditResource.ENROLLMENT,
      resourceId: enrollment.id,
      success: true,
      metadata: { classId, studentId: student.id },
    });

    return { message: 'دانش‌آموز با موفقیت از کلاس حذف شد' };
  }

  async removeTeacherAssignment(classId: string, classTeacherId: string, user?: any) {
    const classObj = await this.prisma.class.findUnique({ where: { id: classId } });
    if (!classObj) {
      throw new NotFoundException('کلاس مورد نظر یافت نشد');
    }

    if (user && user.role !== Role.SUPER_ADMIN && classObj.schoolId !== user.schoolId) {
      throw new ForbiddenException('این کلاس متعلق به مدرسه شما نیست');
    }

    const classTeacher = await this.prisma.classTeacher.findFirst({
      where: {
        id: classTeacherId,
        classId,
      },
    });

    if (!classTeacher) {
      throw new NotFoundException('انتساب دبیر یافت نشد');
    }

    await this.prisma.classTeacher.delete({
      where: { id: classTeacher.id },
    });

    await this.auditLogService.log({
      actorUserId: user?.id || null,
      schoolId: classObj.schoolId,
      action: AuditAction.UNASSIGN,
      resource: AuditResource.TEACHER_ASSIGNMENT,
      resourceId: classTeacher.id,
      success: true,
      metadata: { classId, teacherId: classTeacher.teacherId, courseId: classTeacher.courseId },
    });

    return { message: 'انتساب دبیر با موفقیت حذف شد' };
  }
}

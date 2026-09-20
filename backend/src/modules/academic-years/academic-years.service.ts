import { Injectable, NotFoundException, ForbiddenException, ConflictException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { AuditLogService } from '../audit-logs/audit-logs.service';
import { CreateAcademicYearDto } from './dto/create-academic-year.dto';
import { UpdateAcademicYearDto } from './dto/update-academic-year.dto';
import { CreateTermDto, UpdateTermDto } from './dto/create-term.dto';
import { CreateGradeDto, UpdateGradeDto } from './dto/create-grade.dto';
import { CreateMajorDto, UpdateMajorDto } from './dto/create-major.dto';
import { Role, AuditAction, AuditResource, AcademicYearStatus, TermStatus } from '@prisma/client';

@Injectable()
export class AcademicYearsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogService: AuditLogService,
  ) {}

  // -------------------------------------------------------------
  // 1. ACADEMIC YEARS
  // -------------------------------------------------------------

  async createAcademicYear(dto: CreateAcademicYearDto, schoolId: string, currentUser: any) {
    // Check code uniqueness in school
    const existing = await this.prisma.academicYear.findUnique({
      where: {
        schoolId_code: {
          schoolId,
          code: dto.code,
        },
      },
    });

    if (existing) {
      throw new ConflictException(`سال تحصیلی با کد «${dto.code}» در این مدرسه از قبل ثبت شده است`);
    }

    const isCurrent = dto.isCurrent ?? (dto.status === AcademicYearStatus.ACTIVE);
    const status = dto.status ?? (isCurrent ? AcademicYearStatus.ACTIVE : AcademicYearStatus.PLANNED);

    // If marked current/active, set other years in the same school to isCurrent: false, and ACTIVE ones to CLOSED
    if (isCurrent) {
      await this.prisma.academicYear.updateMany({
        where: { schoolId, isCurrent: true },
        data: { isCurrent: false, status: AcademicYearStatus.CLOSED },
      });
    }

    const title = dto.title || dto.name || dto.code;

    const year = await this.prisma.academicYear.create({
      data: {
        schoolId,
        title,
        code: dto.code,
        startDate: dto.startDate ? new Date(dto.startDate) : undefined,
        endDate: dto.endDate ? new Date(dto.endDate) : undefined,
        status,
        isCurrent,
      },
    });

    await this.auditLogService.log({
      actorUserId: currentUser?.id,
      action: AuditAction.CREATE,
      resource: AuditResource.ACADEMIC_YEAR,
      resourceId: year.id,
      schoolId,
      metadata: { code: year.code, title: year.title, isCurrent: year.isCurrent },
    });

    return year;
  }

  async findCurrentAcademicYear(currentUser: any) {
    const schoolId = currentUser.schoolId;
    if (!schoolId) {
      throw new BadRequestException('شناسه مدرسه مشخص نشده است');
    }

    const currentYear = await this.prisma.academicYear.findFirst({
      where: { schoolId, isCurrent: true },
      include: {
        terms: { orderBy: { code: 'asc' } },
        _count: { select: { classes: true, schedules: true } },
      },
    });

    if (!currentYear) {
      const activeYear = await this.prisma.academicYear.findFirst({
        where: { schoolId, status: AcademicYearStatus.ACTIVE },
        include: {
          terms: { orderBy: { code: 'asc' } },
          _count: { select: { classes: true, schedules: true } },
        },
      });
      if (!activeYear) {
        throw new NotFoundException('هیچ سال تحصیلی فعالی برای این مدرسه یافت نشد');
      }
      return activeYear;
    }

    return currentYear;
  }

  async findAllAcademicYears(
    schoolId?: string,
    query?: {
      search?: string;
      status?: AcademicYearStatus;
      isCurrent?: boolean;
      page?: string;
      limit?: string;
      sortBy?: string;
      sortOrder?: 'asc' | 'desc';
    },
  ) {
    const page = Math.max(1, parseInt(query?.page || '1', 10));
    const limit = Math.min(100, Math.max(1, parseInt(query?.limit || '20', 10)));
    const skip = (page - 1) * limit;

    const where: any = {};
    if (schoolId) {
      where.schoolId = schoolId;
    }
    if (query?.status) {
      where.status = query.status;
    }
    if (typeof query?.isCurrent === 'boolean') {
      where.isCurrent = query.isCurrent;
    }
    if (query?.search) {
      where.OR = [
        { title: { contains: query.search, mode: 'insensitive' } },
        { code: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const [total, data] = await Promise.all([
      this.prisma.academicYear.count({ where }),
      this.prisma.academicYear.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [query?.sortBy || 'code']: query?.sortOrder || 'desc' },
        include: {
          terms: { orderBy: { code: 'asc' } },
          _count: { select: { classes: true, schedules: true } },
        },
      }),
    ]);

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOneAcademicYear(id: string, currentUser: any) {
    const year = await this.prisma.academicYear.findUnique({
      where: { id },
      include: {
        school: { select: { id: true, name: true, code: true } },
        terms: { orderBy: { code: 'asc' } },
        _count: { select: { classes: true, schedules: true } },
      },
    });

    if (!year) {
      throw new NotFoundException('سال تحصیلی مورد نظر یافت نشد');
    }

    if (currentUser.role !== Role.SUPER_ADMIN && year.schoolId !== currentUser.schoolId) {
      throw new ForbiddenException('شما دسترسی به این سال تحصیلی را ندارید');
    }

    return year;
  }

  async updateAcademicYear(id: string, dto: UpdateAcademicYearDto, currentUser: any) {
    const year = await this.findOneAcademicYear(id, currentUser);

    if (dto.code && dto.code !== year.code) {
      const conflict = await this.prisma.academicYear.findUnique({
        where: {
          schoolId_code: {
            schoolId: year.schoolId,
            code: dto.code,
          },
        },
      });
      if (conflict) {
        throw new ConflictException(`سال تحصیلی با کد «${dto.code}» در این مدرسه از قبل ثبت شده است`);
      }
    }

    const isCurrent = dto.isCurrent ?? (dto.status === AcademicYearStatus.ACTIVE ? true : undefined);

    if (isCurrent === true) {
      await this.prisma.academicYear.updateMany({
        where: { schoolId: year.schoolId, id: { not: id }, isCurrent: true },
        data: { isCurrent: false, status: AcademicYearStatus.CLOSED },
      });
    }

    const updated = await this.prisma.academicYear.update({
      where: { id },
      data: {
        title: dto.title ?? dto.name,
        code: dto.code,
        startDate: dto.startDate ? new Date(dto.startDate) : undefined,
        endDate: dto.endDate ? new Date(dto.endDate) : undefined,
        status: dto.status,
        isCurrent: dto.isCurrent,
      },
      include: {
        terms: true,
      },
    });

    await this.auditLogService.log({
      actorUserId: currentUser?.id,
      action: AuditAction.UPDATE,
      resource: AuditResource.ACADEMIC_YEAR,
      resourceId: id,
      schoolId: year.schoolId,
      metadata: { changes: dto },
    });

    return updated;
  }

  async activateAcademicYear(id: string, currentUser: any) {
    const year = await this.findOneAcademicYear(id, currentUser);

    // Deactivate all other years for the school
    await this.prisma.academicYear.updateMany({
      where: { schoolId: year.schoolId, id: { not: id } },
      data: { isCurrent: false, status: AcademicYearStatus.CLOSED },
    });

    const updated = await this.prisma.academicYear.update({
      where: { id },
      data: {
        isCurrent: true,
        status: AcademicYearStatus.ACTIVE,
      },
    });

    await this.auditLogService.log({
      actorUserId: currentUser?.id,
      action: AuditAction.ACTIVATE,
      resource: AuditResource.ACADEMIC_YEAR,
      resourceId: id,
      schoolId: year.schoolId,
      metadata: { code: year.code, title: year.title },
    });

    return updated;
  }

  async deleteAcademicYear(id: string, currentUser: any) {
    const year = await this.findOneAcademicYear(id, currentUser);

    const classCount = await this.prisma.class.count({
      where: { academicYearId: id },
    });

    if (classCount > 0) {
      throw new BadRequestException(`امکان حذف سال تحصیلی دارای ${classCount} کلاس فعال وجود ندارد. لطفاً ابتدا کلاس‌ها را آرشیو یا منتقل کنید.`);
    }

    await this.prisma.academicYear.delete({
      where: { id },
    });

    await this.auditLogService.log({
      actorUserId: currentUser?.id,
      action: AuditAction.DELETE,
      resource: AuditResource.ACADEMIC_YEAR,
      resourceId: id,
      schoolId: year.schoolId,
      metadata: { code: year.code, title: year.title },
    });

    return { message: 'سال تحصیلی با موفقیت حذف شد' };
  }

  // -------------------------------------------------------------
  // 2. TERMS / SEMESTERS
  // -------------------------------------------------------------

  async createTerm(academicYearId: string, dto: CreateTermDto, currentUser: any) {
    const year = await this.findOneAcademicYear(academicYearId, currentUser);

    const existing = await this.prisma.term.findUnique({
      where: {
        academicYearId_code: {
          academicYearId,
          code: dto.code,
        },
      },
    });

    if (existing) {
      throw new ConflictException(`ترمی با کد «${dto.code}» در این سال تحصیلی از قبل ثبت شده است`);
    }

    if (dto.isCurrent) {
      await this.prisma.term.updateMany({
        where: { academicYearId, isCurrent: true },
        data: { isCurrent: false, status: TermStatus.CLOSED },
      });
    }

    const title = dto.title || dto.name || dto.code;

    const term = await this.prisma.term.create({
      data: {
        schoolId: year.schoolId,
        academicYearId,
        title,
        code: dto.code,
        startDate: dto.startDate ? new Date(dto.startDate) : undefined,
        endDate: dto.endDate ? new Date(dto.endDate) : undefined,
        status: dto.status ?? (dto.isCurrent ? TermStatus.ACTIVE : TermStatus.PLANNED),
        isCurrent: dto.isCurrent ?? false,
      },
    });

    await this.auditLogService.log({
      actorUserId: currentUser?.id,
      action: AuditAction.CREATE,
      resource: AuditResource.TERM,
      resourceId: term.id,
      schoolId: year.schoolId,
      metadata: { code: term.code, title: term.title, academicYearId },
    });

    return term;
  }

  async findAllTerms(academicYearId: string, currentUser: any) {
    await this.findOneAcademicYear(academicYearId, currentUser);

    return this.prisma.term.findMany({
      where: { academicYearId },
      orderBy: { code: 'asc' },
    });
  }

  async updateTerm(academicYearId: string, termId: string, dto: UpdateTermDto, currentUser: any) {
    await this.findOneAcademicYear(academicYearId, currentUser);

    const term = await this.prisma.term.findFirst({
      where: { id: termId, academicYearId },
    });

    if (!term) {
      throw new NotFoundException('ترم تحصیلی مورد نظر یافت نشد');
    }

    if (dto.code && dto.code !== term.code) {
      const conflict = await this.prisma.term.findUnique({
        where: {
          academicYearId_code: {
            academicYearId,
            code: dto.code,
          },
        },
      });
      if (conflict) {
        throw new ConflictException(`ترمی با کد «${dto.code}» در این سال تحصیلی از قبل ثبت شده است`);
      }
    }

    if (dto.isCurrent) {
      await this.prisma.term.updateMany({
        where: { academicYearId, id: { not: termId }, isCurrent: true },
        data: { isCurrent: false, status: TermStatus.CLOSED },
      });
    }

    const updated = await this.prisma.term.update({
      where: { id: termId },
      data: {
        title: dto.title ?? dto.name,
        code: dto.code,
        startDate: dto.startDate ? new Date(dto.startDate) : undefined,
        endDate: dto.endDate ? new Date(dto.endDate) : undefined,
        status: dto.status,
        isCurrent: dto.isCurrent,
      },
    });

    await this.auditLogService.log({
      actorUserId: currentUser?.id,
      action: AuditAction.UPDATE,
      resource: AuditResource.TERM,
      resourceId: termId,
      schoolId: term.schoolId,
      metadata: { changes: dto },
    });

    return updated;
  }

  async deleteTerm(academicYearId: string, termId: string, currentUser: any) {
    await this.findOneAcademicYear(academicYearId, currentUser);

    const term = await this.prisma.term.findFirst({
      where: { id: termId, academicYearId },
    });

    if (!term) {
      throw new NotFoundException('ترم تحصیلی مورد نظر یافت نشد');
    }

    await this.prisma.term.delete({
      where: { id: termId },
    });

    await this.auditLogService.log({
      actorUserId: currentUser?.id,
      action: AuditAction.DELETE,
      resource: AuditResource.TERM,
      resourceId: termId,
      schoolId: term.schoolId,
    });

    return { message: 'ترم تحصیلی با موفقیت حذف شد' };
  }

  // -------------------------------------------------------------
  // 3. GRADES (پایه‌های تحصیلی)
  // -------------------------------------------------------------

  async createGrade(dto: CreateGradeDto, schoolId: string, currentUser: any) {
    const existing = await this.prisma.grade.findUnique({
      where: {
        schoolId_code: {
          schoolId,
          code: dto.code,
        },
      },
    });

    if (existing) {
      throw new ConflictException(`پایه‌ای با کد «${dto.code}» در این مدرسه از قبل ثبت شده است`);
    }

    const grade = await this.prisma.grade.create({
      data: {
        schoolId,
        name: dto.name,
        code: dto.code,
        orderIndex: dto.orderIndex ?? 10,
        description: dto.description,
        isActive: dto.isActive ?? true,
      },
    });

    await this.auditLogService.log({
      actorUserId: currentUser?.id,
      action: AuditAction.CREATE,
      resource: AuditResource.GRADE,
      resourceId: grade.id,
      schoolId,
      metadata: { name: grade.name, code: grade.code },
    });

    return grade;
  }

  async findAllGrades(
    schoolId?: string,
    query?: {
      search?: string;
      isActive?: boolean;
      page?: string;
      limit?: string;
    },
  ) {
    const page = Math.max(1, parseInt(query?.page || '1', 10));
    const limit = Math.min(100, Math.max(1, parseInt(query?.limit || '50', 10)));
    const skip = (page - 1) * limit;

    const where: any = {};
    if (schoolId) {
      where.schoolId = schoolId;
    }
    if (typeof query?.isActive === 'boolean') {
      where.isActive = query.isActive;
    }
    if (query?.search) {
      where.OR = [
        { name: { contains: query.search, mode: 'insensitive' } },
        { code: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const [total, data] = await Promise.all([
      this.prisma.grade.count({ where }),
      this.prisma.grade.findMany({
        where,
        skip,
        take: limit,
        orderBy: [{ orderIndex: 'asc' }, { code: 'asc' }],
        include: {
          _count: { select: { classes: true } },
        },
      }),
    ]);

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOneGrade(id: string, currentUser: any) {
    const grade = await this.prisma.grade.findUnique({
      where: { id },
      include: {
        _count: { select: { classes: true } },
      },
    });

    if (!grade) {
      throw new NotFoundException('پایه تحصیلی مورد نظر یافت نشد');
    }

    if (currentUser.role !== Role.SUPER_ADMIN && grade.schoolId !== currentUser.schoolId) {
      throw new ForbiddenException('شما دسترسی به این پایه تحصیلی را ندارید');
    }

    return grade;
  }

  async updateGrade(id: string, dto: UpdateGradeDto, currentUser: any) {
    const grade = await this.findOneGrade(id, currentUser);

    if (dto.code && dto.code !== grade.code) {
      const conflict = await this.prisma.grade.findUnique({
        where: {
          schoolId_code: {
            schoolId: grade.schoolId,
            code: dto.code,
          },
        },
      });
      if (conflict) {
        throw new ConflictException(`پایه‌ای با کد «${dto.code}» در این مدرسه از قبل ثبت شده است`);
      }
    }

    const updated = await this.prisma.grade.update({
      where: { id },
      data: {
        name: dto.name,
        code: dto.code,
        orderIndex: dto.orderIndex,
        description: dto.description,
        isActive: dto.isActive,
      },
    });

    await this.auditLogService.log({
      actorUserId: currentUser?.id,
      action: AuditAction.UPDATE,
      resource: AuditResource.GRADE,
      resourceId: id,
      schoolId: grade.schoolId,
      metadata: { changes: dto },
    });

    return updated;
  }

  async deleteGrade(id: string, currentUser: any) {
    const grade = await this.findOneGrade(id, currentUser);

    const classCount = await this.prisma.class.count({
      where: { gradeId: id },
    });

    if (classCount > 0) {
      throw new BadRequestException(`امکان حذف پایه دارای ${classCount} کلاس وجود ندارد.`);
    }

    await this.prisma.grade.delete({
      where: { id },
    });

    await this.auditLogService.log({
      actorUserId: currentUser?.id,
      action: AuditAction.DELETE,
      resource: AuditResource.GRADE,
      resourceId: id,
      schoolId: grade.schoolId,
    });

    return { message: 'پایه تحصیلی با موفقیت حذف شد' };
  }

  // -------------------------------------------------------------
  // 4. MAJORS (رشته‌های تحصیلی)
  // -------------------------------------------------------------

  async createMajor(dto: CreateMajorDto, schoolId: string, currentUser: any) {
    const existing = await this.prisma.major.findUnique({
      where: {
        schoolId_code: {
          schoolId,
          code: dto.code,
        },
      },
    });

    if (existing) {
      throw new ConflictException(`رشته‌ای با کد «${dto.code}» در این مدرسه از قبل ثبت شده است`);
    }

    const major = await this.prisma.major.create({
      data: {
        schoolId,
        name: dto.name,
        code: dto.code,
        description: dto.description,
        isActive: dto.isActive ?? true,
      },
    });

    await this.auditLogService.log({
      actorUserId: currentUser?.id,
      action: AuditAction.CREATE,
      resource: AuditResource.MAJOR,
      resourceId: major.id,
      schoolId,
      metadata: { name: major.name, code: major.code },
    });

    return major;
  }

  async findAllMajors(
    schoolId?: string,
    query?: {
      search?: string;
      isActive?: boolean;
      page?: string;
      limit?: string;
    },
  ) {
    const page = Math.max(1, parseInt(query?.page || '1', 10));
    const limit = Math.min(100, Math.max(1, parseInt(query?.limit || '50', 10)));
    const skip = (page - 1) * limit;

    const where: any = {};
    if (schoolId) {
      where.schoolId = schoolId;
    }
    if (typeof query?.isActive === 'boolean') {
      where.isActive = query.isActive;
    }
    if (query?.search) {
      where.OR = [
        { name: { contains: query.search, mode: 'insensitive' } },
        { code: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const [total, data] = await Promise.all([
      this.prisma.major.count({ where }),
      this.prisma.major.findMany({
        where,
        skip,
        take: limit,
        orderBy: { code: 'asc' },
        include: {
          _count: { select: { classes: true } },
        },
      }),
    ]);

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOneMajor(id: string, currentUser: any) {
    const major = await this.prisma.major.findUnique({
      where: { id },
      include: {
        _count: { select: { classes: true } },
      },
    });

    if (!major) {
      throw new NotFoundException('رشته تحصیلی مورد نظر یافت نشد');
    }

    if (currentUser.role !== Role.SUPER_ADMIN && major.schoolId !== currentUser.schoolId) {
      throw new ForbiddenException('شما دسترسی به این رشته تحصیلی را ندارید');
    }

    return major;
  }

  async updateMajor(id: string, dto: UpdateMajorDto, currentUser: any) {
    const major = await this.findOneMajor(id, currentUser);

    if (dto.code && dto.code !== major.code) {
      const conflict = await this.prisma.major.findUnique({
        where: {
          schoolId_code: {
            schoolId: major.schoolId,
            code: dto.code,
          },
        },
      });
      if (conflict) {
        throw new ConflictException(`رشته‌ای با کد «${dto.code}» در این مدرسه از قبل ثبت شده است`);
      }
    }

    const updated = await this.prisma.major.update({
      where: { id },
      data: {
        name: dto.name,
        code: dto.code,
        description: dto.description,
        isActive: dto.isActive,
      },
    });

    await this.auditLogService.log({
      actorUserId: currentUser?.id,
      action: AuditAction.UPDATE,
      resource: AuditResource.MAJOR,
      resourceId: id,
      schoolId: major.schoolId,
      metadata: { changes: dto },
    });

    return updated;
  }

  async deleteMajor(id: string, currentUser: any) {
    const major = await this.findOneMajor(id, currentUser);

    const classCount = await this.prisma.class.count({
      where: { majorId: id },
    });

    if (classCount > 0) {
      throw new BadRequestException(`امکان حذف رشته دارای ${classCount} کلاس وجود ندارد.`);
    }

    await this.prisma.major.delete({
      where: { id },
    });

    await this.auditLogService.log({
      actorUserId: currentUser?.id,
      action: AuditAction.DELETE,
      resource: AuditResource.MAJOR,
      resourceId: id,
      schoolId: major.schoolId,
    });

    return { message: 'رشته تحصیلی با موفقیت حذف شد' };
  }
}

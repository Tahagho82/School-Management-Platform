import { Injectable, ConflictException, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { CreateSchoolDto } from './dto/create-school.dto';
import { UpdateSchoolDto } from './dto/update-school.dto';
import { Role, AuditAction, AuditResource } from '@prisma/client';
import { AuditLogService } from '../audit-logs/audit-logs.service';
import { parsePagination, paginateResponse } from '../../common/utils/pagination.util';
import { SAFE_USER_SELECT } from '../../common/utils/user-select.util';

@Injectable()
export class SchoolsService {
  constructor(
    private prisma: PrismaService,
    private auditLogService: AuditLogService,
  ) {}

  async create(createSchoolDto: CreateSchoolDto, currentUser?: any) {
    const existing = await this.prisma.school.findUnique({
      where: { code: createSchoolDto.code },
    });
    if (existing) {
      throw new ConflictException('مدرسه‌ای با این کد قبلاً ثبت شده است');
    }

    const school = await this.prisma.school.create({
      data: {
        name: createSchoolDto.name,
        code: createSchoolDto.code,
        address: createSchoolDto.address,
        phone: createSchoolDto.phone,
        maxStudents: createSchoolDto.maxStudents ?? 500,
        maxTeachers: createSchoolDto.maxTeachers ?? 50,
        maxCounselors: createSchoolDto.maxCounselors ?? 10,
        maxVicePrincipals: createSchoolDto.maxVicePrincipals ?? 2,
        maxUsers: createSchoolDto.maxUsers ?? 600,
        isActive: createSchoolDto.isActive ?? true,
      },
    });

    await this.auditLogService.log({
      actorUserId: currentUser?.id || null,
      schoolId: school.id,
      action: AuditAction.CREATE,
      resource: AuditResource.SCHOOL,
      resourceId: school.id,
      success: true,
      metadata: { name: school.name, code: school.code },
    });

    return school;
  }

  async findAll(query?: {
    search?: string;
    isActive?: boolean | string;
    page?: number | string;
    limit?: number | string;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
  }) {
    const where: any = {};

    if (query?.isActive !== undefined && query?.isActive !== '') {
      where.isActive = String(query.isActive) === 'true';
    }

    if (query?.search) {
      where.OR = [
        { name: { contains: query.search, mode: 'insensitive' } },
        { code: { contains: query.search, mode: 'insensitive' } },
        { address: { contains: query.search, mode: 'insensitive' } },
        { phone: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const { isPaginated, page, limit, skip } = parsePagination(query || {});

    let orderBy: any = { createdAt: 'desc' };
    if (query?.sortBy) {
      const allowed = ['createdAt', 'name', 'code', 'isActive'];
      if (allowed.includes(query.sortBy)) {
        orderBy = { [query.sortBy]: query.sortOrder === 'asc' ? 'asc' : 'desc' };
      }
    }

    const [total, schools] = await Promise.all([
      isPaginated ? this.prisma.school.count({ where }) : Promise.resolve(0),
      this.prisma.school.findMany({
        where,
        include: {
          _count: {
            select: {
              users: true,
              classes: true,
              tasks: true,
            },
          },
          users: {
            select: {
              id: true,
              role: true,
              firstName: true,
              lastName: true,
              username: true,
            },
          },
        },
        orderBy,
        skip: isPaginated ? skip : undefined,
        take: isPaginated ? limit : undefined,
      }),
    ]);

    const formatted = schools.map((school) => {
      const studentCount = school.users.filter((u) => u.role === Role.STUDENT).length;
      const teacherCount = school.users.filter((u) => u.role === Role.TEACHER).length;
      const counselorCount = school.users.filter((u) => u.role === Role.COUNSELOR).length;
      const adminCount = school.users.filter((u) => u.role === Role.SCHOOL_ADMIN).length;

      return {
        id: school.id,
        name: school.name,
        code: school.code,
        address: school.address,
        phone: school.phone,
        maxStudents: school.maxStudents,
        maxTeachers: school.maxTeachers,
        maxCounselors: school.maxCounselors,
        maxVicePrincipals: school.maxVicePrincipals,
        maxUsers: school.maxUsers,
        isActive: school.isActive,
        createdAt: school.createdAt,
        stats: {
          totalUsers: school._count.users,
          studentCount,
          teacherCount,
          counselorCount,
          adminCount,
          classesCount: school._count.classes,
          tasksCount: school._count.tasks,
        },
      };
    });

    return paginateResponse(formatted, total || formatted.length, page, limit, isPaginated);
  }

  async findOne(id: string) {
    const school = await this.prisma.school.findUnique({
      where: { id },
      include: {
        users: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            username: true,
            role: true,
            email: true,
            phone: true,
            isActive: true,
          },
        },
        classes: {
          include: {
            teacher: { include: { user: { select: SAFE_USER_SELECT } } },
            _count: { select: { enrollments: true } },
          },
        },
      },
    });

    if (!school) {
      throw new NotFoundException('مدرسه مورد نظر یافت نشد');
    }

    return school;
  }

  async update(id: string, updateSchoolDto: UpdateSchoolDto, currentUser?: any) {
    const school = await this.prisma.school.findUnique({ where: { id } });
    if (!school) {
      throw new NotFoundException('مدرسه مورد نظر یافت نشد');
    }

    if (updateSchoolDto.code && updateSchoolDto.code !== school.code) {
      const duplicate = await this.prisma.school.findUnique({
        where: { code: updateSchoolDto.code },
      });
      if (duplicate) {
        throw new ConflictException('مدرسه‌ای با این کد قبلاً ثبت شده است');
      }
    }

    if (
      updateSchoolDto.maxStudents !== undefined ||
      updateSchoolDto.maxTeachers !== undefined ||
      updateSchoolDto.maxCounselors !== undefined ||
      updateSchoolDto.maxVicePrincipals !== undefined ||
      updateSchoolDto.maxUsers !== undefined
    ) {
      const activeUsers = await this.prisma.user.findMany({
        where: { schoolId: id, isActive: true },
        select: { role: true },
      });

      const totalActive = activeUsers.length;
      if (updateSchoolDto.maxUsers !== undefined && updateSchoolDto.maxUsers < totalActive) {
        throw new BadRequestException(
          `امکان کاهش سقف کاربران به کمتر از تعداد کاربران فعال (${totalActive} کاربر) وجود ندارد`,
        );
      }

      if (updateSchoolDto.maxStudents !== undefined) {
        const activeStudents = activeUsers.filter((u) => u.role === Role.STUDENT).length;
        if (updateSchoolDto.maxStudents < activeStudents) {
          throw new BadRequestException(
            `امکان کاهش ظرفیت دانش‌آموزان به کمتر از تعداد فعال فعلی (${activeStudents} دانش‌آموز) وجود ندارد`,
          );
        }
      }

      if (updateSchoolDto.maxTeachers !== undefined) {
        const activeTeachers = activeUsers.filter((u) => u.role === Role.TEACHER).length;
        if (updateSchoolDto.maxTeachers < activeTeachers) {
          throw new BadRequestException(
            `امکان کاهش ظرفیت دبیران به کمتر از تعداد فعال فعلی (${activeTeachers} دبیر) وجود ندارد`,
          );
        }
      }

      if (updateSchoolDto.maxCounselors !== undefined) {
        const activeCounselors = activeUsers.filter((u) => u.role === Role.COUNSELOR).length;
        if (updateSchoolDto.maxCounselors < activeCounselors) {
          throw new BadRequestException(
            `امکان کاهش ظرفیت مشاوران به کمتر از تعداد فعال فعلی (${activeCounselors} مشاور) وجود ندارد`,
          );
        }
      }

      if (updateSchoolDto.maxVicePrincipals !== undefined) {
        const activeVps = activeUsers.filter((u) => u.role === Role.VICE_PRINCIPAL).length;
        if (updateSchoolDto.maxVicePrincipals < activeVps) {
          throw new BadRequestException(
            `امکان کاهش ظرفیت معاونان به کمتر از تعداد فعال فعلی (${activeVps} معاون) وجود ندارد`,
          );
        }
      }
    }

    const updated = await this.prisma.school.update({
      where: { id },
      data: updateSchoolDto,
    });

    await this.auditLogService.log({
      actorUserId: currentUser?.id || null,
      schoolId: updated.id,
      action: AuditAction.UPDATE,
      resource: AuditResource.SCHOOL,
      resourceId: updated.id,
      success: true,
      metadata: { updatedFields: Object.keys(updateSchoolDto) },
    });

    return updated;
  }

  async toggleActive(id: string, isActive: boolean | undefined, currentUser: any) {
    const school = await this.prisma.school.findUnique({ where: { id } });
    if (!school) {
      throw new NotFoundException('مدرسه مورد نظر یافت نشد');
    }

    const newActiveState = isActive !== undefined ? isActive : !school.isActive;

    const updated = await this.prisma.school.update({
      where: { id },
      data: { isActive: newActiveState },
    });

    await this.auditLogService.log({
      actorUserId: currentUser?.id || null,
      schoolId: updated.id,
      action: newActiveState ? AuditAction.ACTIVATE : AuditAction.DEACTIVATE,
      resource: AuditResource.SCHOOL,
      resourceId: updated.id,
      success: true,
      metadata: { schoolName: updated.name, isActive: newActiveState },
    });

    return updated;
  }
}

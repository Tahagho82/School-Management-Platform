import { Injectable, ConflictException, BadRequestException, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { Role, AuditAction, AuditResource } from '@prisma/client';
import { AuditLogService } from '../audit-logs/audit-logs.service';
import * as bcrypt from 'bcryptjs';
import { parsePagination, paginateResponse } from '../../common/utils/pagination.util';
import { SAFE_USER_SELECT } from '../../common/utils/user-select.util';

@Injectable()
export class UsersService {
  constructor(
    private prisma: PrismaService,
    private auditLogService: AuditLogService,
  ) {}

  async create(dto: CreateUserDto, currentUser?: any) {
    // Role restrictions if created by SCHOOL_ADMIN
    if (currentUser && currentUser.role === Role.SCHOOL_ADMIN) {
      const allowedRoles: Role[] = [Role.TEACHER, Role.COUNSELOR, Role.STUDENT, Role.PARENT];
      if (!allowedRoles.includes(dto.role)) {
        throw new ForbiddenException({
          statusCode: 403,
          error: 'FORBIDDEN_ROLE',
          message: 'مدیر مدرسه فقط مجاز به ایجاد حساب‌های دبیر، مشاور، دانش‌آموز و اولیا در مدرسه خود است',
        });
      }
      if (!currentUser.schoolId) {
        throw new ForbiddenException('مدیر مدرسه به مدرسه‌ای منتسب نیست');
      }
      dto.schoolId = currentUser.schoolId;
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);

    // 1. Create user and role-specific profile inside an atomic transaction to prevent race conditions
    const createdUser = await this.prisma.$transaction(async (tx) => {
      // Check duplicate username, email, or nationalCode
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
        if (duplicate.username === dto.username) {
          throw new ConflictException('نام کاربری تکراری است');
        }
        if (dto.email && duplicate.email === dto.email) {
          throw new ConflictException('ایمیل تکراری است');
        }
        if (dto.nationalCode && duplicate.nationalCode === dto.nationalCode) {
          throw new ConflictException('کد ملی تکراری است');
        }
      }

      // Validate school limits if assigned to school
      if (dto.schoolId) {
        // Concurrency protection: Lock school row to prevent race conditions during parallel creation
        await tx.$executeRaw`SELECT id FROM "School" WHERE id = ${dto.schoolId} FOR UPDATE`;

        const school = await tx.school.findUnique({
          where: { id: dto.schoolId },
          select: {
            id: true,
            isActive: true,
            maxUsers: true,
            maxStudents: true,
            maxTeachers: true,
            maxCounselors: true,
            maxVicePrincipals: true,
          },
        });

        if (!school) {
          throw new NotFoundException('مدرسه مورد نظر یافت نشد');
        }

        if (!school.isActive) {
          throw new BadRequestException('امکان افزودن کاربر به مدرسه غیرفعال وجود ندارد');
        }

        const totalUsers = await tx.user.count({
          where: { schoolId: dto.schoolId, isActive: true },
        });

        if (totalUsers >= school.maxUsers) {
          throw new ForbiddenException({
            statusCode: 403,
            error: 'LIMIT_REACHED',
            message: `سقف مجاز کل کاربران مدرسه تکمیل شده است (حداکثر ${school.maxUsers} کاربر)`,
          });
        }

        if (dto.role === Role.STUDENT) {
          const studentCount = await tx.user.count({
            where: { schoolId: dto.schoolId, role: Role.STUDENT, isActive: true },
          });
          if (studentCount >= school.maxStudents) {
            throw new ForbiddenException({
              statusCode: 403,
              error: 'LIMIT_REACHED',
              message: `سقف مجاز ظرفیت دانش‌آموزان مدرسه پر شده است (حداکثر ${school.maxStudents} دانش‌آموز)`,
            });
          }
        } else if (dto.role === Role.TEACHER) {
          const teacherCount = await tx.user.count({
            where: { schoolId: dto.schoolId, role: Role.TEACHER, isActive: true },
          });
          if (teacherCount >= school.maxTeachers) {
            throw new ForbiddenException({
              statusCode: 403,
              error: 'LIMIT_REACHED',
              message: `سقف مجاز ظرفیت دبیران مدرسه پر شده است (حداکثر ${school.maxTeachers} دبیر)`,
            });
          }
        } else if (dto.role === Role.COUNSELOR) {
          const counselorCount = await tx.user.count({
            where: { schoolId: dto.schoolId, role: Role.COUNSELOR, isActive: true },
          });
          if (counselorCount >= school.maxCounselors) {
            throw new ForbiddenException({
              statusCode: 403,
              error: 'LIMIT_REACHED',
              message: `سقف مجاز ظرفیت مشاوران مدرسه پر شده است (حداکثر ${school.maxCounselors} مشاور)`,
            });
          }
        } else if (dto.role === Role.VICE_PRINCIPAL) {
          const vpCount = await tx.user.count({
            where: { schoolId: dto.schoolId, role: Role.VICE_PRINCIPAL, isActive: true },
          });
          if (vpCount >= school.maxVicePrincipals) {
            throw new ForbiddenException({
              statusCode: 403,
              error: 'LIMIT_REACHED',
              message: `سقف مجاز ظرفیت معاونان مدرسه پر شده است (حداکثر ${school.maxVicePrincipals} معاون)`,
            });
          }
        }
      }

      // Verify counselor if assigned during student creation
      if (dto.role === Role.STUDENT && dto.counselorId) {
        const counselor = await tx.counselorProfile.findUnique({
          where: { id: dto.counselorId },
          include: { user: { select: SAFE_USER_SELECT } },
        });
        if (!counselor || (dto.schoolId && counselor.schoolId && counselor.schoolId !== dto.schoolId)) {
          throw new ForbiddenException('مشاور انتخاب‌شده در این مدرسه فعالیت ندارد');
        }
      }

      const user = await tx.user.create({
        data: {
          username: dto.username,
          passwordHash,
          firstName: dto.firstName,
          lastName: dto.lastName,
          role: dto.role,
          email: dto.email,
          nationalCode: dto.nationalCode,
          phone: dto.phone,
          schoolId: dto.schoolId,
        },
      });

      if (dto.role === Role.STUDENT) {
        await tx.studentProfile.create({
          data: {
            userId: user.id,
            schoolId: dto.schoolId,
            gradeLevel: dto.gradeLevel || 'پایه نامشخص',
            major: dto.major,
            studentNumber: dto.studentNumber,
            counselorId: dto.counselorId,
          },
        });
      } else if (dto.role === Role.TEACHER) {
        await tx.teacherProfile.create({
          data: {
            userId: user.id,
            schoolId: dto.schoolId,
            specialization: dto.specialization || 'عمومی',
            employeeCode: dto.employeeCode,
            degree: dto.degree,
          },
        });
      } else if (dto.role === Role.COUNSELOR) {
        await tx.counselorProfile.create({
          data: {
            userId: user.id,
            schoolId: dto.schoolId,
            specialization: dto.specialization || 'مشاوره تحصیلی',
            roomNumber: dto.roomNumber,
          },
        });
      } else if (dto.role === Role.PARENT) {
        await tx.parentProfile.create({
          data: {
            userId: user.id,
            schoolId: dto.schoolId,
            phone: dto.phone,
          },
        });
      }

      return await tx.user.findUnique({
        where: { id: user.id },
        select: {
          id: true,
          username: true,
          firstName: true,
          lastName: true,
          email: true,
          phone: true,
          nationalCode: true,
          role: true,
          isActive: true,
          schoolId: true,
          createdAt: true,
          studentProfile: true,
          teacherProfile: true,
          counselorProfile: true,
        },
      });
    });

    await this.auditLogService.log({
      actorUserId: currentUser?.id || null,
      schoolId: createdUser.schoolId || currentUser?.schoolId || null,
      action: AuditAction.CREATE,
      resource: AuditResource.USER,
      resourceId: createdUser.id,
      success: true,
      metadata: { username: createdUser.username, role: createdUser.role },
    });

    return createdUser;
  }

  async findAll(
    query: {
      role?: Role;
      schoolId?: string;
      search?: string;
      status?: string;
      classId?: string;
      counselorId?: string;
      page?: number | string;
      limit?: number | string;
      sortBy?: string;
      sortOrder?: 'asc' | 'desc';
    },
    currentUser?: any,
  ) {
    const { isPaginated, page, limit, skip } = parsePagination(query);
    const where: any = {};
    const andConditions: any[] = [];

    if (query.role) {
      where.role = query.role;
    }

    if (query.status) {
      if (query.status === 'ACTIVE') where.isActive = true;
      else if (query.status === 'INACTIVE') where.isActive = false;
    }

    // 1. Strict School & Persona Assignment Scoping
    if (!currentUser || currentUser.role === Role.SUPER_ADMIN) {
      if (query.schoolId) {
        where.schoolId = query.schoolId;
      }
      if (query.counselorId) {
        where.studentProfile = { counselorId: query.counselorId };
      }
    } else if (currentUser.role === Role.SCHOOL_ADMIN || currentUser.role === Role.VICE_PRINCIPAL) {
      // Must have an assigned school
      if (!currentUser.schoolId) {
        return paginateResponse([], 0, page, limit, isPaginated);
      }
      where.schoolId = currentUser.schoolId;

      if (query.counselorId) {
        where.studentProfile = { counselorId: query.counselorId };
      }
    } else if (currentUser.role === Role.COUNSELOR) {
      if (!currentUser.schoolId) {
        return paginateResponse([], 0, page, limit, isPaginated);
      }
      where.schoolId = currentUser.schoolId;
      const counselorProfileId = currentUser.counselorProfile?.id;

      if (query.role === Role.STUDENT) {
        if (!counselorProfileId) {
          return paginateResponse([], 0, page, limit, isPaginated);
        }
        where.studentProfile = { counselorId: counselorProfileId };
      } else if (!query.role) {
        // In general user queries, counselor can see school staff, but any student must be assigned to them
        andConditions.push({
          OR: [
            { role: { not: Role.STUDENT } },
            {
              role: Role.STUDENT,
              studentProfile: { counselorId: counselorProfileId || '__NONE__' },
            },
          ],
        });
      }
    } else if (currentUser.role === Role.TEACHER) {
      if (!currentUser.schoolId) {
        return paginateResponse([], 0, page, limit, isPaginated);
      }
      where.schoolId = currentUser.schoolId;
      const teacherProfileId = currentUser.teacherProfile?.id;

      const teacherStudentScope = {
        studentProfile: {
          enrollments: {
            some: {
              class: {
                OR: [
                  { teacherId: teacherProfileId || '__NONE__' },
                  { classTeachers: { some: { teacherId: teacherProfileId || '__NONE__' } } },
                ],
              },
            },
          },
        },
      };

      if (query.role === Role.STUDENT) {
        if (!teacherProfileId) {
          return paginateResponse([], 0, page, limit, isPaginated);
        }
        where.studentProfile = teacherStudentScope.studentProfile;
      } else if (!query.role) {
        // Teacher can see school staff, but students must be enrolled in teacher's classes
        andConditions.push({
          OR: [
            { role: { not: Role.STUDENT } },
            {
              role: Role.STUDENT,
              ...teacherStudentScope,
            },
          ],
        });
      }
    } else if (currentUser.role === Role.STUDENT) {
      if (!currentUser.schoolId) {
        return paginateResponse([], 0, page, limit, isPaginated);
      }
      where.schoolId = currentUser.schoolId;
      const studentProfileId = currentUser.studentProfile?.id;

      andConditions.push({
        OR: [
          { id: currentUser.id },
          { counselorProfile: { students: { some: { id: studentProfileId || '__NONE__' } } } },
          {
            teacherProfile: {
              OR: [
                { classes: { some: { enrollments: { some: { studentId: studentProfileId || '__NONE__' } } } } },
                { classTeachers: { some: { class: { enrollments: { some: { studentId: studentProfileId || '__NONE__' } } } } } },
              ],
            },
          },
          {
            studentProfile: {
              enrollments: {
                some: {
                  class: {
                    enrollments: { some: { studentId: studentProfileId || '__NONE__' } },
                  },
                },
              },
            },
          },
        ],
      });
    }

    // 2. Class ID filter
    if (query.classId) {
      andConditions.push({
        OR: [
          { studentProfile: { enrollments: { some: { classId: query.classId } } } },
          { teacherProfile: { classes: { some: { id: query.classId } } } },
          { teacherProfile: { classTeachers: { some: { classId: query.classId } } } },
        ],
      });
    }

    // 3. Search filter (strictly combined with AND to never escape scope)
    if (query.search) {
      andConditions.push({
        OR: [
          { firstName: { contains: query.search, mode: 'insensitive' } },
          { lastName: { contains: query.search, mode: 'insensitive' } },
          { username: { contains: query.search, mode: 'insensitive' } },
          { nationalCode: { contains: query.search, mode: 'insensitive' } },
          { phone: { contains: query.search, mode: 'insensitive' } },
          { email: { contains: query.search, mode: 'insensitive' } },
        ],
      });
    }

    if (andConditions.length > 0) {
      where.AND = andConditions;
    }

    let orderBy: any = { createdAt: 'desc' };
    if (query.sortBy) {
      const allowedSortFields = ['createdAt', 'updatedAt', 'firstName', 'lastName', 'username'];
      if (allowedSortFields.includes(query.sortBy)) {
        orderBy = { [query.sortBy]: query.sortOrder === 'asc' ? 'asc' : 'desc' };
      }
    }

    const [total, users] = await Promise.all([
      isPaginated ? this.prisma.user.count({ where }) : Promise.resolve(0),
      this.prisma.user.findMany({
        where,
        select: {
          id: true,
          username: true,
          firstName: true,
          lastName: true,
          email: true,
          phone: true,
          nationalCode: true,
          role: true,
          isActive: true,
          schoolId: true,
          createdAt: true,
          school: {
            select: {
              id: true,
              name: true,
              code: true,
            },
          },
          studentProfile: {
            include: {
              counselor: { include: { user: { select: SAFE_USER_SELECT } } },
            },
          },
          teacherProfile: true,
          counselorProfile: true,
        },
        orderBy,
        skip: isPaginated ? skip : undefined,
        take: isPaginated ? limit : undefined,
      }),
    ]);

    return paginateResponse(users, total || users.length, page, limit, isPaginated);
  }

  async findOne(id: string, currentUser?: any) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        username: true,
        firstName: true,
        lastName: true,
        email: true,
        phone: true,
        nationalCode: true,
        role: true,
        isActive: true,
        schoolId: true,
        createdAt: true,
        school: true,
        studentProfile: {
          include: {
            counselor: { include: { user: { select: SAFE_USER_SELECT } } },
            enrollments: { include: { class: true } },
          },
        },
        teacherProfile: {
          include: {
            classes: true,
            classTeachers: true,
          },
        },
        counselorProfile: {
          include: {
            students: { include: { user: { select: SAFE_USER_SELECT } } },
          },
        },
      },
    });

    if (!user) {
      throw new NotFoundException('کاربر مورد نظر یافت نشد');
    }

    if (currentUser && currentUser.role !== Role.SUPER_ADMIN && currentUser.id !== id) {
      // 1. School isolation: both must belong to the exact same school
      if (!user.schoolId || !currentUser.schoolId || user.schoolId !== currentUser.schoolId) {
        throw new ForbiddenException('شما اجازه مشاهده اطلاعات این کاربر را ندارید');
      }

      // 2. Counselor scoping: if target is a student, must be assigned to this counselor
      if (currentUser.role === Role.COUNSELOR && user.role === Role.STUDENT) {
        const counselorProfileId = currentUser.counselorProfile?.id;
        if (!counselorProfileId || user.studentProfile?.counselorId !== counselorProfileId) {
          throw new ForbiddenException('این دانش‌آموز به شما اختصاص داده نشده است');
        }
      }

      // 3. Teacher scoping: if target is a student, must be enrolled in teacher's class
      if (currentUser.role === Role.TEACHER && user.role === Role.STUDENT) {
        const teacherProfileId = currentUser.teacherProfile?.id;
        if (!teacherProfileId) {
          throw new ForbiddenException('شما به عنوان دبیر به کلاسی منتسب نیستید');
        }
        const hasCommonClass = await this.prisma.enrollment.findFirst({
          where: {
            studentId: user.studentProfile?.id,
            class: {
              OR: [
                { teacherId: teacherProfileId },
                { classTeachers: { some: { teacherId: teacherProfileId } } },
              ],
            },
          },
        });
        if (!hasCommonClass) {
          throw new ForbiddenException('این دانش‌آموز در کلاس‌های شما عضویت ندارد');
        }
      }

      // 4. Student scoping: can only see self, assigned counselor, class teachers, or classmates
      if (currentUser.role === Role.STUDENT) {
        const studentProfileId = currentUser.studentProfile?.id;
        const isMyCounselor = user.counselorProfile?.students?.some((s: any) => s.userId === currentUser.id);
        const isMyTeacher = await this.prisma.enrollment.findFirst({
          where: {
            studentId: studentProfileId,
            class: {
              OR: [
                { teacher: { userId: user.id } },
                { classTeachers: { some: { teacher: { userId: user.id } } } },
              ],
            },
          },
        });
        const isClassmate = await this.prisma.enrollment.findFirst({
          where: {
            student: { userId: user.id },
            class: {
              enrollments: { some: { studentId: studentProfileId } },
            },
          },
        });

        if (!isMyCounselor && !isMyTeacher && !isClassmate) {
          throw new ForbiddenException('شما اجازه مشاهده اطلاعات این کاربر را ندارید');
        }
      }
    }

    return user;
  }

  async update(id: string, dto: UpdateUserDto, currentUser?: any) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      include: {
        studentProfile: true,
        teacherProfile: true,
        counselorProfile: true,
      },
    });
    if (!user) {
      throw new NotFoundException('کاربر مورد نظر یافت نشد');
    }

    if (currentUser) {
      if (currentUser.role === Role.SUPER_ADMIN) {
        // SUPER_ADMIN can edit any user
      } else if (currentUser.role === Role.SCHOOL_ADMIN) {
        // SCHOOL_ADMIN can only edit staff/students in their school
        if (user.schoolId !== currentUser.schoolId) {
          throw new ForbiddenException('شما فقط مجاز به ویرایش کاربران مدرسه خود هستید');
        }
        const manageableRoles: Role[] = [Role.TEACHER, Role.COUNSELOR, Role.STUDENT];
        if (!manageableRoles.includes(user.role)) {
          throw new ForbiddenException('مدیر مدرسه فقط مجاز به مدیریت دبیران، مشاوران و دانش‌آموزان است');
        }
        // Cannot change role or schoolId
        delete (dto as any).role;
        delete dto.schoolId;
      } else if (currentUser.id === id) {
        // Self edit
        delete (dto as any).role;
        delete dto.schoolId;
        delete dto.isActive;
      } else {
        throw new ForbiddenException('شما اجازه ویرایش این کاربر را ندارید');
      }
    }

    const {
      gradeLevel,
      major,
      studentNumber,
      counselorId,
      specialization,
      employeeCode,
      degree,
      roomNumber,
      password,
      ...userData
    } = dto;

    const data: any = { ...userData };
    if (password) {
      data.passwordHash = await bcrypt.hash(password, 10);
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      if (data.username || data.email || data.nationalCode) {
        const duplicate = await tx.user.findFirst({
          where: {
            id: { not: id },
            OR: [
              data.username ? { username: data.username } : undefined,
              data.email ? { email: data.email } : undefined,
              data.nationalCode ? { nationalCode: data.nationalCode } : undefined,
            ].filter(Boolean) as any,
          },
        });
        if (duplicate) {
          if (data.username && duplicate.username === data.username) throw new ConflictException('نام کاربری تکراری است');
          if (data.email && duplicate.email === data.email) throw new ConflictException('ایمیل تکراری است');
          if (data.nationalCode && duplicate.nationalCode === data.nationalCode) throw new ConflictException('کد ملی تکراری است');
        }
      }

      const u = await tx.user.update({
        where: { id },
        data,
        select: {
          id: true,
          username: true,
          firstName: true,
          lastName: true,
          email: true,
          phone: true,
          nationalCode: true,
          role: true,
          isActive: true,
          schoolId: true,
          updatedAt: true,
        },
      });

      if (user.role === Role.STUDENT) {
        const studentData: any = {};
        if (gradeLevel !== undefined) studentData.gradeLevel = gradeLevel;
        if (major !== undefined) studentData.major = major;
        if (counselorId !== undefined) {
          if (counselorId) {
            const counselor = await tx.counselorProfile.findUnique({
              where: { id: counselorId },
            });
            if (!counselor || counselor.schoolId !== user.schoolId) {
              throw new BadRequestException('مشاور انتخابی باید در همان مدرسه دانش‌آموز باشد');
            }
          }
          studentData.counselorId = counselorId;
        }

        if (Object.keys(studentData).length > 0) {
          await tx.studentProfile.upsert({
            where: { userId: id },
            update: studentData,
            create: {
              userId: id,
              schoolId: user.schoolId,
              gradeLevel: gradeLevel || 'پایه نامشخص',
              major,
              studentNumber,
              counselorId,
            },
          });
        }
      } else if (user.role === Role.TEACHER) {
        const teacherData: any = {};
        if (specialization !== undefined) teacherData.specialization = specialization;
        if (employeeCode !== undefined) teacherData.employeeCode = employeeCode;
        if (degree !== undefined) teacherData.degree = degree;

        if (Object.keys(teacherData).length > 0) {
          await tx.teacherProfile.upsert({
            where: { userId: id },
            update: teacherData,
            create: {
              userId: id,
              schoolId: user.schoolId,
              specialization: specialization || 'عمومی',
              employeeCode,
              degree,
            },
          });
        }
      } else if (user.role === Role.COUNSELOR) {
        const counselorData: any = {};
        if (specialization !== undefined) counselorData.specialization = specialization;
        if (roomNumber !== undefined) counselorData.roomNumber = roomNumber;

        if (Object.keys(counselorData).length > 0) {
          await tx.counselorProfile.upsert({
            where: { userId: id },
            update: counselorData,
            create: {
              userId: id,
              schoolId: user.schoolId,
              specialization: specialization || 'مشاوره تحصیلی',
              roomNumber,
            },
          });
        }
      }

      return await tx.user.findUnique({
        where: { id },
        select: {
          id: true,
          username: true,
          firstName: true,
          lastName: true,
          email: true,
          phone: true,
          nationalCode: true,
          role: true,
          isActive: true,
          schoolId: true,
          updatedAt: true,
          studentProfile: true,
          teacherProfile: true,
          counselorProfile: true,
        },
      });
    });

    await this.auditLogService.log({
      actorUserId: currentUser?.id || null,
      schoolId: updated.schoolId || currentUser?.schoolId || null,
      action: AuditAction.UPDATE,
      resource: AuditResource.USER,
      resourceId: updated.id,
      success: true,
      metadata: { updatedFields: Object.keys(dto) },
    });

    return updated;
  }

  async deactivate(id: string, currentUser: any) {
    if (currentUser.id === id) {
      throw new BadRequestException('امکان غیرفعال‌سازی حساب کاربری خود وجود ندارد');
    }

    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) {
      throw new NotFoundException('کاربر مورد نظر یافت نشد');
    }

    if (currentUser.role === Role.SCHOOL_ADMIN) {
      if (user.schoolId !== currentUser.schoolId) {
        throw new ForbiddenException('شما فقط مجاز به غیرفعال‌سازی کاربران مدرسه خود هستید');
      }
      const manageableRoles: Role[] = [Role.TEACHER, Role.COUNSELOR, Role.STUDENT];
      if (!manageableRoles.includes(user.role)) {
        throw new ForbiddenException('مدیر مدرسه فقط مجاز به غیرفعال‌سازی دبیران، مشاوران و دانش‌آموزان است');
      }
    } else if (currentUser.role !== Role.SUPER_ADMIN) {
      throw new ForbiddenException('شما اجازه غیرفعال‌سازی کاربران را ندارید');
    }

    const updated = await this.prisma.user.update({
      where: { id },
      data: { isActive: false },
      select: {
        id: true,
        username: true,
        firstName: true,
        lastName: true,
        role: true,
        isActive: true,
        schoolId: true,
      },
    });

    await this.auditLogService.log({
      actorUserId: currentUser?.id || null,
      schoolId: updated.schoolId || currentUser?.schoolId || null,
      action: AuditAction.DEACTIVATE,
      resource: AuditResource.USER,
      resourceId: updated.id,
      success: true,
      metadata: { username: updated.username, role: updated.role },
    });

    return updated;
  }

  async activate(id: string, currentUser: any) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) {
      throw new NotFoundException('کاربر مورد نظر یافت نشد');
    }

    if (currentUser.role === Role.SCHOOL_ADMIN) {
      if (user.schoolId !== currentUser.schoolId) {
        throw new ForbiddenException('شما فقط مجاز به فعال‌سازی کاربران مدرسه خود هستید');
      }
      const manageableRoles: Role[] = [Role.TEACHER, Role.COUNSELOR, Role.STUDENT];
      if (!manageableRoles.includes(user.role)) {
        throw new ForbiddenException('مدیر مدرسه فقط مجاز به فعال‌سازی دبیران، مشاوران و دانش‌آموزان است');
      }
    } else if (currentUser.role !== Role.SUPER_ADMIN) {
      throw new ForbiddenException('شما اجازه فعال‌سازی کاربران را ندارید');
    }

    if (user.schoolId) {
      const school = await this.prisma.school.findUnique({
        where: { id: user.schoolId },
        include: {
          users: { where: { isActive: true }, select: { role: true } },
        },
      });
      if (school) {
        if (!school.isActive) {
          throw new BadRequestException('امکان فعال‌سازی کاربر در یک مدرسه غیرفعال وجود ندارد');
        }
        if (school.users.length >= school.maxUsers) {
          throw new ForbiddenException({
            statusCode: 403,
            error: 'LIMIT_REACHED',
            message: `سقف مجاز کل کاربران مدرسه تکمیل شده است (حداکثر ${school.maxUsers} کاربر)`,
          });
        }
        if (user.role === Role.STUDENT) {
          const studentCount = school.users.filter((u) => u.role === Role.STUDENT).length;
          if (studentCount >= school.maxStudents) {
            throw new ForbiddenException({
              statusCode: 403,
              error: 'LIMIT_REACHED',
              message: `سقف مجاز ظرفیت دانش‌آموزان پر شده است`,
            });
          }
        } else if (user.role === Role.TEACHER) {
          const teacherCount = school.users.filter((u) => u.role === Role.TEACHER).length;
          if (teacherCount >= school.maxTeachers) {
            throw new ForbiddenException({
              statusCode: 403,
              error: 'LIMIT_REACHED',
              message: `سقف مجاز ظرفیت دبیران پر شده است`,
            });
          }
        } else if (user.role === Role.COUNSELOR) {
          const counselorCount = school.users.filter((u) => u.role === Role.COUNSELOR).length;
          if (counselorCount >= school.maxCounselors) {
            throw new ForbiddenException({
              statusCode: 403,
              error: 'LIMIT_REACHED',
              message: `سقف مجاز ظرفیت مشاوران پر شده است`,
            });
          }
        }
      }
    }

    const updated = await this.prisma.user.update({
      where: { id },
      data: { isActive: true },
      select: {
        id: true,
        username: true,
        firstName: true,
        lastName: true,
        role: true,
        isActive: true,
        schoolId: true,
      },
    });

    await this.auditLogService.log({
      actorUserId: currentUser?.id || null,
      schoolId: updated.schoolId || currentUser?.schoolId || null,
      action: AuditAction.ACTIVATE,
      resource: AuditResource.USER,
      resourceId: updated.id,
      success: true,
      metadata: { username: updated.username, role: updated.role },
    });

    return updated;
  }

  async assignCounselor(studentId: string, counselorProfileId: string | null, currentUser: any) {
    // Locate student profile either by studentProfile.id or user.id
    const student = await this.prisma.studentProfile.findFirst({
      where: {
        OR: [{ id: studentId }, { userId: studentId }],
      },
      include: { user: { select: SAFE_USER_SELECT } },
    });

    if (!student) {
      throw new NotFoundException('پروفایل دانش‌آموز یافت نشد');
    }

    // Verify school scope
    if (currentUser.role === Role.SCHOOL_ADMIN) {
      const studentSchoolId = student.schoolId || student.user.schoolId;
      if (studentSchoolId !== currentUser.schoolId) {
        throw new ForbiddenException('این دانش‌آموز متعلق به مدرسه شما نیست');
      }
    }

    if (counselorProfileId) {
      // Locate counselor profile either by counselorProfile.id or user.id
      const counselor = await this.prisma.counselorProfile.findFirst({
        where: {
          OR: [{ id: counselorProfileId }, { userId: counselorProfileId }],
        },
        include: { user: { select: SAFE_USER_SELECT } },
      });

      if (!counselor) {
        throw new NotFoundException('پروفایل مشاور یافت نشد');
      }

      const counselorSchoolId = counselor.schoolId || counselor.user.schoolId;
      if (currentUser.role === Role.SCHOOL_ADMIN) {
        if (counselorSchoolId !== currentUser.schoolId) {
          throw new ForbiddenException('مشاور انتخابی متعلق به مدرسه شما نیست');
        }
      }

      const studentSchoolId = student.schoolId || student.user.schoolId;
      if (studentSchoolId && counselorSchoolId && studentSchoolId !== counselorSchoolId) {
        throw new ForbiddenException('دانش‌آموز و مشاور باید متعلق به یک مدرسه باشند');
      }

      const res = await this.prisma.studentProfile.update({
        where: { id: student.id },
        data: { counselorId: counselor.id },
        include: {
          user: { select: SAFE_USER_SELECT },
          counselor: { include: { user: { select: SAFE_USER_SELECT } } },
        },
      });

      await this.auditLogService.log({
        actorUserId: currentUser?.id || null,
        schoolId: student.schoolId || currentUser?.schoolId || null,
        action: AuditAction.ASSIGN,
        resource: AuditResource.COUNSELOR,
        resourceId: counselor.id,
        success: true,
        metadata: { studentId: student.id, studentUserId: student.userId, counselorProfileId: counselor.id },
      });

      return res;
    } else {
      const res = await this.prisma.studentProfile.update({
        where: { id: student.id },
        data: { counselorId: null },
        include: {
          user: { select: SAFE_USER_SELECT },
          counselor: { include: { user: { select: SAFE_USER_SELECT } } },
        },
      });

      await this.auditLogService.log({
        actorUserId: currentUser?.id || null,
        schoolId: student.schoolId || currentUser?.schoolId || null,
        action: AuditAction.UNASSIGN,
        resource: AuditResource.COUNSELOR,
        resourceId: null,
        success: true,
        metadata: { studentId: student.id, studentUserId: student.userId },
      });

      return res;
    }
  }

  async bulkDeactivate(ids: string[], currentUser: any) {
    if (!ids || ids.length === 0) {
      throw new BadRequestException('حداقل یک شناسه برای غیرفعال‌سازی گروهی باید ارسال شود');
    }
    const uniqueIds = Array.from(new Set(ids));

    if (uniqueIds.includes(currentUser.id)) {
      throw new BadRequestException('امکان غیرفعال‌سازی حساب کاربری خود در عملیات گروهی وجود ندارد');
    }

    const users = await this.prisma.user.findMany({
      where: { id: { in: uniqueIds } },
      select: { id: true, username: true, role: true, schoolId: true, isActive: true },
    });

    if (users.length !== uniqueIds.length) {
      throw new NotFoundException('یک یا چند کاربر انتخاب‌شده در سامانه یافت نشد');
    }

    if (currentUser.role === Role.SCHOOL_ADMIN) {
      const outOfScope = users.some((u) => u.schoolId !== currentUser.schoolId);
      if (outOfScope) {
        throw new ForbiddenException('عملیات گروهی لغو شد: شما فقط مجاز به غیرفعال‌سازی کاربران مدرسه خود هستید');
      }

      const manageableRoles: Role[] = [Role.TEACHER, Role.COUNSELOR, Role.STUDENT];
      const hasUnmanageableRole = users.some((u) => !manageableRoles.includes(u.role));
      if (hasUnmanageableRole) {
        throw new ForbiddenException('مدیر مدرسه فقط مجاز به غیرفعال‌سازی دبیران، مشاوران و دانش‌آموزان است');
      }
    } else if (currentUser.role !== Role.SUPER_ADMIN) {
      throw new ForbiddenException('شما اجازه غیرفعال‌سازی کاربران را ندارید');
    }

    await this.prisma.user.updateMany({
      where: { id: { in: uniqueIds } },
      data: { isActive: false },
    });

    const schoolId = users[0]?.schoolId || currentUser?.schoolId || null;

    await this.auditLogService.log({
      actorUserId: currentUser?.id || null,
      schoolId,
      action: AuditAction.DEACTIVATE,
      resource: AuditResource.USER,
      resourceId: uniqueIds[0],
      success: true,
      metadata: {
        bulk: true,
        count: uniqueIds.length,
        userIds: uniqueIds,
        usernames: users.map((u) => u.username),
      },
    });

    return {
      success: true,
      count: uniqueIds.length,
      message: `${uniqueIds.length} کاربر با موفقیت غیرفعال شدند`,
    };
  }

  async bulkActivate(ids: string[], currentUser: any) {
    if (!ids || ids.length === 0) {
      throw new BadRequestException('حداقل یک شناسه برای فعال‌سازی گروهی باید ارسال شود');
    }
    const uniqueIds = Array.from(new Set(ids));

    const users = await this.prisma.user.findMany({
      where: { id: { in: uniqueIds } },
      select: { id: true, username: true, role: true, schoolId: true, isActive: true },
    });

    if (users.length !== uniqueIds.length) {
      throw new NotFoundException('یک یا چند کاربر انتخاب‌شده در سامانه یافت نشد');
    }

    if (currentUser.role === Role.SCHOOL_ADMIN) {
      const outOfScope = users.some((u) => u.schoolId !== currentUser.schoolId);
      if (outOfScope) {
        throw new ForbiddenException('عملیات گروهی لغو شد: شما فقط مجاز به فعال‌سازی کاربران مدرسه خود هستید');
      }

      const manageableRoles: Role[] = [Role.TEACHER, Role.COUNSELOR, Role.STUDENT];
      const hasUnmanageableRole = users.some((u) => !manageableRoles.includes(u.role));
      if (hasUnmanageableRole) {
        throw new ForbiddenException('مدیر مدرسه فقط مجاز به فعال‌سازی دبیران، مشاوران و دانش‌آموزان است');
      }
    } else if (currentUser.role !== Role.SUPER_ADMIN) {
      throw new ForbiddenException('شما اجازه فعال‌سازی کاربران را ندارید');
    }

    const schoolId = users[0]?.schoolId || currentUser?.schoolId;
    if (schoolId) {
      const school = await this.prisma.school.findUnique({
        where: { id: schoolId },
        include: {
          users: { where: { isActive: true }, select: { role: true } },
        },
      });

      if (school) {
        if (!school.isActive) {
          throw new BadRequestException('امکان فعال‌سازی کاربر در یک مدرسه غیرفعال وجود ندارد');
        }

        const currentlyInactive = users.filter((u) => !u.isActive);
        if (school.users.length + currentlyInactive.length > school.maxUsers) {
          throw new ForbiddenException({
            statusCode: 403,
            error: 'LIMIT_REACHED',
            message: `سقف مجاز کل کاربران مدرسه با فعال‌سازی این تعداد تکمیل می‌شود (حداکثر ${school.maxUsers} کاربر)`,
          });
        }
      }
    }

    await this.prisma.user.updateMany({
      where: { id: { in: uniqueIds } },
      data: { isActive: true },
    });

    await this.auditLogService.log({
      actorUserId: currentUser?.id || null,
      schoolId: schoolId || null,
      action: AuditAction.ACTIVATE,
      resource: AuditResource.USER,
      resourceId: uniqueIds[0],
      success: true,
      metadata: {
        bulk: true,
        count: uniqueIds.length,
        userIds: uniqueIds,
        usernames: users.map((u) => u.username),
      },
    });

    return {
      success: true,
      count: uniqueIds.length,
      message: `${uniqueIds.length} کاربر با موفقیت فعال شدند`,
    };
  }
}

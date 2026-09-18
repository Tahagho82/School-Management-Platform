import { Controller, Get, Post, Patch, Body, Param, Query, UseGuards, ForbiddenException } from '@nestjs/common';
import { SchoolsService } from './schools.service';
import { CreateSchoolDto } from './dto/create-school.dto';
import { UpdateSchoolDto } from './dto/update-school.dto';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Role } from '@prisma/client';

@Controller('schools')
export class SchoolsController {
  constructor(private readonly schoolsService: SchoolsService) {}

  @Post()
  @Roles(Role.SUPER_ADMIN)
  create(@Body() createSchoolDto: CreateSchoolDto, @CurrentUser() user: any) {
    return this.schoolsService.create(createSchoolDto, user);
  }

  @Get()
  @Roles(Role.SUPER_ADMIN)
  findAll(
    @Query('search') search?: string,
    @Query('isActive') isActive?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('sortBy') sortBy?: string,
    @Query('sortOrder') sortOrder?: 'asc' | 'desc',
  ) {
    return this.schoolsService.findAll({ search, isActive, page, limit, sortBy, sortOrder });
  }

  @Get('my-school')
  findMySchool(@CurrentUser() user: any) {
    if (!user.schoolId && user.role !== Role.SUPER_ADMIN) {
      throw new ForbiddenException('شما به هیچ مدرسه‌ای منتسب نیستید');
    }
    return this.schoolsService.findOne(user.schoolId);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @CurrentUser() user: any) {
    if (user.role !== Role.SUPER_ADMIN && user.schoolId !== id) {
      throw new ForbiddenException('شما اجازه مشاهده اطلاعات مدرسه دیگری را ندارید');
    }
    return this.schoolsService.findOne(id);
  }

  @Patch(':id')
  @Roles(Role.SUPER_ADMIN, Role.SCHOOL_ADMIN)
  update(
    @Param('id') id: string,
    @Body() updateSchoolDto: UpdateSchoolDto,
    @CurrentUser() user: any,
  ) {
    if (user.role === Role.SCHOOL_ADMIN) {
      if (user.schoolId !== id) {
        throw new ForbiddenException('شما اجازه ویرایش اطلاعات مدرسه دیگری را ندارید');
      }
      delete updateSchoolDto.code;
      delete updateSchoolDto.isActive;
      delete updateSchoolDto.maxStudents;
      delete updateSchoolDto.maxTeachers;
      delete updateSchoolDto.maxCounselors;
      delete updateSchoolDto.maxVicePrincipals;
      delete updateSchoolDto.maxUsers;
    }
    return this.schoolsService.update(id, updateSchoolDto, user);
  }

  @Patch(':id/status')
  @Roles(Role.SUPER_ADMIN)
  toggleStatus(
    @Param('id') id: string,
    @Body() body?: { isActive?: boolean },
    @CurrentUser() user?: any,
  ) {
    return this.schoolsService.toggleActive(id, body?.isActive, user);
  }
}

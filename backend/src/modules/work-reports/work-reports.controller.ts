import { Controller, Get, Post, Patch, Delete, Body, Param, Query, UseGuards, ForbiddenException } from '@nestjs/common';
import { WorkReportsService } from './work-reports.service';
import { CreateWorkReportDto } from './dto/create-work-report.dto';
import { UpdateWorkReportDto } from './dto/update-work-report.dto';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Role } from '@prisma/client';

@Controller('work-reports')
export class WorkReportsController {
  constructor(private readonly workReportsService: WorkReportsService) {}

  @Post()
  @Roles(Role.STUDENT)
  create(@Body() dto: CreateWorkReportDto, @CurrentUser() user: any) {
    const studentProfileId = user.studentProfile?.id;
    if (!studentProfileId) {
      throw new ForbiddenException('پروفایل دانش‌آموز یافت نشد');
    }
    return this.workReportsService.create(dto, studentProfileId, user.schoolId, user);
  }

  @Get()
  @Roles(Role.STUDENT, Role.COUNSELOR, Role.SCHOOL_ADMIN, Role.VICE_PRINCIPAL, Role.SUPER_ADMIN)
  findAll(
    @CurrentUser() user: any,
    @Query('studentProfileId') studentProfileId?: string,
    @Query('date') date?: string,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('sortBy') sortBy?: string,
    @Query('sortOrder') sortOrder?: 'asc' | 'desc',
  ) {
    const commonParams = { date, search, page, limit, sortBy, sortOrder };

    if (user.role === Role.STUDENT) {
      return this.workReportsService.findAll({
        studentProfileId: user.studentProfile?.id,
        ...commonParams,
      });
    }

    if (user.role === Role.COUNSELOR) {
      return this.workReportsService.findAll({
        counselorProfileId: user.counselorProfile?.id,
        studentProfileId,
        ...commonParams,
      });
    }

    if (user.role === Role.SUPER_ADMIN) {
      return this.workReportsService.findAll({ studentProfileId, ...commonParams });
    }

    // SCHOOL_ADMIN, VICE_PRINCIPAL
    return this.workReportsService.findAll({ schoolId: user.schoolId, studentProfileId, ...commonParams });
  }

  @Get(':id')
  @Roles(Role.STUDENT, Role.COUNSELOR, Role.SCHOOL_ADMIN, Role.VICE_PRINCIPAL, Role.SUPER_ADMIN)
  findOne(@Param('id') id: string, @CurrentUser() user: any) {
    return this.workReportsService.findOne(id, user);
  }

  @Patch(':id')
  @Roles(Role.STUDENT, Role.COUNSELOR, Role.SCHOOL_ADMIN, Role.SUPER_ADMIN)
  update(
    @Param('id') id: string,
    @Body() dto: UpdateWorkReportDto,
    @CurrentUser() user: any,
  ) {
    return this.workReportsService.update(id, dto, user);
  }

  @Delete(':id')
  @Roles(Role.STUDENT, Role.COUNSELOR, Role.SCHOOL_ADMIN, Role.SUPER_ADMIN)
  remove(@Param('id') id: string, @CurrentUser() user: any) {
    return this.workReportsService.delete(id, user);
  }
}

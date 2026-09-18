import { Controller, Get, Post, Patch, Delete, Body, Param, Query, UseGuards, ForbiddenException } from '@nestjs/common';
import { StudyPlansService } from './study-plans.service';
import { CreateStudyPlanDto } from './dto/create-study-plan.dto';
import { UpdateStudyPlanDto } from './dto/update-study-plan.dto';
import { AddPlanItemDto } from './dto/add-plan-item.dto';
import { UpdatePlanItemDto } from './dto/update-plan-item.dto';
import { UpdatePlanStatusDto } from './dto/update-plan-status.dto';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Role } from '@prisma/client';

@Controller('study-plans')
export class StudyPlansController {
  constructor(private readonly studyPlansService: StudyPlansService) {}

  @Post()
  @Roles(Role.COUNSELOR, Role.SUPER_ADMIN)
  create(@Body() dto: CreateStudyPlanDto, @CurrentUser() user: any) {
    const counselorProfileId = user.counselorProfile?.id;
    if (!counselorProfileId && user.role !== Role.SUPER_ADMIN) {
      throw new ForbiddenException('فقط مشاوران مجاز به تعریف برنامه مطالعاتی هستند');
    }
    return this.studyPlansService.create(dto, counselorProfileId, user.schoolId, user);
  }

  @Get()
  findAll(
    @CurrentUser() user: any,
    @Query('studentId') studentId?: string,
    @Query('search') search?: string,
    @Query('status') status?: any,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('sortBy') sortBy?: string,
    @Query('sortOrder') sortOrder?: 'asc' | 'desc',
  ) {
    const commonParams = { search, status, page, limit, sortBy, sortOrder };

    if (user.role === Role.STUDENT) {
      return this.studyPlansService.findAll({ studentProfileId: user.studentProfile?.id, ...commonParams });
    }
    if (user.role === Role.COUNSELOR) {
      return this.studyPlansService.findAll({
        counselorProfileId: user.counselorProfile?.id,
        studentProfileId: studentId,
        ...commonParams,
      });
    }
    if (user.role === Role.TEACHER) {
      throw new ForbiddenException('معلمان مجاز به دسترسی به برنامه‌های مطالعاتی نیستند');
    }
    if (user.role === Role.SUPER_ADMIN) {
      return this.studyPlansService.findAll({ studentProfileId: studentId, ...commonParams });
    }
    return this.studyPlansService.findAll({ schoolId: user.schoolId, studentProfileId: studentId, ...commonParams });
  }

  @Get('counselor/overview')
  @Roles(Role.COUNSELOR, Role.SUPER_ADMIN, Role.SCHOOL_ADMIN, Role.VICE_PRINCIPAL)
  getCounselorOverview(@CurrentUser() user: any) {
    return this.studyPlansService.getCounselorOverview(user);
  }

  @Get('students/:studentId/progress')
  @Roles(Role.STUDENT, Role.COUNSELOR, Role.SCHOOL_ADMIN, Role.VICE_PRINCIPAL, Role.SUPER_ADMIN)
  getStudentProgress(@Param('studentId') studentId: string, @CurrentUser() user: any) {
    return this.studyPlansService.getStudentProgress(studentId, user);
  }

  @Get('students/:studentId/daily')
  @Roles(Role.STUDENT, Role.COUNSELOR, Role.SCHOOL_ADMIN, Role.VICE_PRINCIPAL, Role.SUPER_ADMIN)
  getStudentDailyPlan(
    @Param('studentId') studentId: string,
    @Query('date') date: string,
    @CurrentUser() user: any,
  ) {
    return this.studyPlansService.getStudentDailyPlan(studentId, date, user);
  }

  @Get('students/:studentId/weekly')
  @Roles(Role.STUDENT, Role.COUNSELOR, Role.SCHOOL_ADMIN, Role.VICE_PRINCIPAL, Role.SUPER_ADMIN)
  getStudentWeeklyPlan(@Param('studentId') studentId: string, @CurrentUser() user: any) {
    return this.studyPlansService.getStudentWeeklyPlan(studentId, user);
  }

  @Patch('items/:itemId/toggle')
  @Roles(Role.STUDENT, Role.COUNSELOR, Role.SCHOOL_ADMIN, Role.SUPER_ADMIN)
  toggleItem(@Param('itemId') itemId: string, @Body('isCompleted') isCompleted: boolean, @CurrentUser() user: any) {
    return this.studyPlansService.toggleItemCompletion(itemId, isCompleted, user);
  }

  @Patch('items/:itemId/status')
  @Roles(Role.STUDENT, Role.COUNSELOR, Role.SCHOOL_ADMIN, Role.SUPER_ADMIN)
  updateStatus(
    @Param('itemId') itemId: string,
    @Body('status') status: any,
    @Body('isCompleted') isCompleted: boolean,
    @CurrentUser() user: any,
  ) {
    return this.studyPlansService.updateItemStatus(itemId, status, isCompleted, user);
  }

  @Patch('items/:itemId')
  @Roles(Role.COUNSELOR, Role.SUPER_ADMIN, Role.SCHOOL_ADMIN)
  updateItem(
    @Param('itemId') itemId: string,
    @Body() dto: UpdatePlanItemDto,
    @CurrentUser() user: any,
  ) {
    return this.studyPlansService.updateItem(itemId, dto, user);
  }

  @Delete('items/:itemId')
  @Roles(Role.COUNSELOR, Role.SUPER_ADMIN, Role.SCHOOL_ADMIN)
  deleteItem(@Param('itemId') itemId: string, @CurrentUser() user: any) {
    return this.studyPlansService.deleteItem(itemId, user);
  }

  @Patch(':id/status')
  @Roles(Role.COUNSELOR, Role.SUPER_ADMIN, Role.SCHOOL_ADMIN)
  updatePlanStatus(
    @Param('id') id: string,
    @Body() dto: UpdatePlanStatusDto,
    @CurrentUser() user: any,
  ) {
    return this.studyPlansService.updatePlanStatus(id, dto, user);
  }

  @Get(':id')
  @Roles(Role.STUDENT, Role.COUNSELOR, Role.SCHOOL_ADMIN, Role.VICE_PRINCIPAL, Role.SUPER_ADMIN)
  findOne(@Param('id') id: string, @CurrentUser() user: any) {
    return this.studyPlansService.findOne(id, user);
  }

  @Patch(':id')
  @Roles(Role.COUNSELOR, Role.SUPER_ADMIN, Role.SCHOOL_ADMIN)
  update(
    @Param('id') id: string,
    @Body() dto: UpdateStudyPlanDto,
    @CurrentUser() user: any,
  ) {
    return this.studyPlansService.update(id, dto, user);
  }

  @Post(':id/items')
  @Roles(Role.COUNSELOR, Role.SUPER_ADMIN, Role.SCHOOL_ADMIN)
  addItem(@Param('id') id: string, @Body() dto: AddPlanItemDto, @CurrentUser() user: any) {
    return this.studyPlansService.addItem(id, dto, user);
  }

  @Delete(':id')
  @Roles(Role.COUNSELOR, Role.SUPER_ADMIN, Role.SCHOOL_ADMIN)
  delete(@Param('id') id: string, @CurrentUser() user: any) {
    return this.studyPlansService.delete(id, user);
  }
}

import { Controller, Get, Post, Patch, Delete, Body, Param, Query, UseGuards, ForbiddenException, HttpCode, HttpStatus } from '@nestjs/common';
import { AssignmentsService } from './assignments.service';
import { CreateAssignmentDto } from './dto/create-assignment.dto';
import { UpdateAssignmentDto } from './dto/update-assignment.dto';
import { SubmitAssignmentDto } from './dto/submit-assignment.dto';
import { GradeSubmissionDto } from './dto/grade-submission.dto';
import { BulkActionDto } from '../../common/dto/bulk-action.dto';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Role } from '@prisma/client';

@Controller('assignments')
export class AssignmentsController {
  constructor(private readonly assignmentsService: AssignmentsService) {}

  @Post()
  @Roles(Role.TEACHER, Role.SUPER_ADMIN)
  create(@Body() dto: CreateAssignmentDto, @CurrentUser() user: any) {
    const teacherProfileId = user.teacherProfile?.id;
    if (!teacherProfileId && user.role !== Role.SUPER_ADMIN) {
      throw new ForbiddenException('فقط معلمان مجاز به تعریف تکلیف هستند');
    }
    return this.assignmentsService.create(dto, teacherProfileId, user);
  }

  @Post('bulk-delete')
  @HttpCode(HttpStatus.OK)
  @Roles(Role.TEACHER, Role.SUPER_ADMIN, Role.SCHOOL_ADMIN)
  bulkDelete(@Body() dto: BulkActionDto, @CurrentUser() user: any) {
    return this.assignmentsService.bulkDeleteAssignments(dto.ids, user);
  }

  @Get()
  findAll(
    @Query('search') search?: string,
    @Query('classId') classId?: string,
    @Query('courseId') courseId?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('sortBy') sortBy?: string,
    @Query('sortOrder') sortOrder?: 'asc' | 'desc',
    @CurrentUser() user?: any,
  ) {
    const params: any = {
      search,
      classId,
      courseId,
      page,
      limit,
      sortBy,
      sortOrder,
    };

    if (user.role === Role.TEACHER) {
      params.teacherProfileId = user.teacherProfile?.id;
      params.schoolId = user.schoolId;
    } else if (user.role === Role.STUDENT) {
      params.studentProfileId = user.studentProfile?.id;
    } else if (user.role !== Role.SUPER_ADMIN) {
      params.schoolId = user.schoolId;
    }

    return this.assignmentsService.findAll(params);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @CurrentUser() user: any) {
    return this.assignmentsService.findOne(id, user);
  }

  @Patch(':id')
  @Roles(Role.TEACHER, Role.SUPER_ADMIN, Role.SCHOOL_ADMIN)
  update(
    @Param('id') id: string,
    @Body() dto: UpdateAssignmentDto,
    @CurrentUser() user: any,
  ) {
    return this.assignmentsService.update(id, dto, user);
  }

  @Delete(':id')
  @Roles(Role.TEACHER, Role.SUPER_ADMIN, Role.SCHOOL_ADMIN)
  remove(@Param('id') id: string, @CurrentUser() user: any) {
    return this.assignmentsService.delete(id, user);
  }

  @Post(':id/submissions')
  @Roles(Role.STUDENT)
  submit(
    @Param('id') id: string,
    @Body() dto: SubmitAssignmentDto,
    @CurrentUser() user: any,
  ) {
    const studentProfileId = user.studentProfile?.id;
    if (!studentProfileId) {
      throw new ForbiddenException('پروفایل دانش‌آموز یافت نشد');
    }
    return this.assignmentsService.submit(id, studentProfileId, dto, user);
  }

  @Patch('submissions/:submissionId/grade')
  @Roles(Role.TEACHER, Role.SUPER_ADMIN)
  grade(
    @Param('submissionId') submissionId: string,
    @Body() dto: GradeSubmissionDto,
    @CurrentUser() user: any,
  ) {
    return this.assignmentsService.gradeSubmission(submissionId, dto, user);
  }
}

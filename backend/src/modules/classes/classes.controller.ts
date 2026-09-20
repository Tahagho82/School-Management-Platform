import { Controller, Get, Post, Patch, Delete, Body, Param, Query, UseGuards, ForbiddenException, HttpCode, HttpStatus } from '@nestjs/common';
import { ClassesService } from './classes.service';
import { CreateClassDto } from './dto/create-class.dto';
import { UpdateClassDto } from './dto/update-class.dto';
import { UpdateCourseDto } from './dto/update-course.dto';
import { EnrollStudentDto } from './dto/enroll-student.dto';
import { BulkActionDto } from '../../common/dto/bulk-action.dto';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Role } from '@prisma/client';

@Controller('classes')
export class ClassesController {
  constructor(private readonly classesService: ClassesService) {}

  @Post()
  @Roles(Role.SUPER_ADMIN, Role.SCHOOL_ADMIN)
  create(@Body() dto: CreateClassDto, @CurrentUser() user: any) {
    const schoolId = user.role === Role.SUPER_ADMIN ? (dto.schoolId || user.schoolId) : user.schoolId;
    if (!schoolId) {
      throw new ForbiddenException('شناسه مدرسه مشخص نشده است');
    }
    return this.classesService.create(dto, schoolId, user);
  }

  @Get()
  findAll(
    @Query('search') search?: string,
    @Query('gradeLevel') gradeLevel?: string,
    @Query('academicYear') academicYear?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('sortBy') sortBy?: string,
    @Query('sortOrder') sortOrder?: 'asc' | 'desc',
    @CurrentUser() user?: any,
  ) {
    const query = { search, gradeLevel, academicYear, page, limit, sortBy, sortOrder };
    if (user.role === Role.SUPER_ADMIN) {
      return this.classesService.findAll(undefined, undefined, undefined, query);
    }
    if (user.role === Role.TEACHER) {
      return this.classesService.findAll(user.schoolId, user.teacherProfile?.id, undefined, query);
    }
    if (user.role === Role.STUDENT) {
      return this.classesService.findAll(user.schoolId, undefined, user.studentProfile?.id, query);
    }
    // SCHOOL_ADMIN, VICE_PRINCIPAL, COUNSELOR see all classes of their school
    return this.classesService.findAll(user.schoolId, undefined, undefined, query);
  }

  @Get('courses')
  getCourses(
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('sortBy') sortBy?: string,
    @Query('sortOrder') sortOrder?: 'asc' | 'desc',
    @CurrentUser() user?: any,
  ) {
    const schoolId = user.role === Role.SUPER_ADMIN ? undefined : user.schoolId;
    return this.classesService.getCourses(schoolId, { search, page, limit, sortBy, sortOrder });
  }

  @Post('courses')
  @Roles(Role.SUPER_ADMIN, Role.SCHOOL_ADMIN)
  createCourse(@Body() body: { name: string; code: string; schoolId?: string }, @CurrentUser() user: any) {
    const schoolId = user.role === Role.SUPER_ADMIN ? (body.schoolId || user.schoolId) : user.schoolId;
    if (!schoolId) {
      throw new ForbiddenException('شناسه مدرسه مشخص نشده است');
    }
    return this.classesService.createCourse(body.name, body.code, schoolId, user);
  }

  @Get('courses/:courseId')
  getCourse(@Param('courseId') courseId: string, @CurrentUser() user: any) {
    return this.classesService.getCourse(courseId, user);
  }

  @Patch('courses/:courseId')
  @Roles(Role.SUPER_ADMIN, Role.SCHOOL_ADMIN)
  updateCourse(
    @Param('courseId') courseId: string,
    @Body() dto: UpdateCourseDto,
    @CurrentUser() user: any,
  ) {
    return this.classesService.updateCourse(courseId, dto, user);
  }

  @Post('courses/bulk-delete')
  @HttpCode(HttpStatus.OK)
  @Roles(Role.SUPER_ADMIN, Role.SCHOOL_ADMIN)
  bulkDeleteCourses(@Body() dto: BulkActionDto, @CurrentUser() user: any) {
    return this.classesService.bulkDeleteCourses(dto.ids, user);
  }

  @Delete('courses/:courseId')
  @Roles(Role.SUPER_ADMIN, Role.SCHOOL_ADMIN)
  deleteCourse(@Param('courseId') courseId: string, @CurrentUser() user: any) {
    return this.classesService.deleteCourse(courseId, user);
  }

  @Post('bulk-delete')
  @HttpCode(HttpStatus.OK)
  @Roles(Role.SUPER_ADMIN, Role.SCHOOL_ADMIN)
  bulkDeleteClasses(@Body() dto: BulkActionDto, @CurrentUser() user: any) {
    return this.classesService.bulkDeleteClasses(dto.ids, user);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @CurrentUser() user: any) {
    return this.classesService.findOne(id, user);
  }

  @Patch(':id')
  @Roles(Role.SUPER_ADMIN, Role.SCHOOL_ADMIN)
  updateClass(
    @Param('id') id: string,
    @Body() dto: UpdateClassDto,
    @CurrentUser() user: any,
  ) {
    return this.classesService.updateClass(id, dto, user);
  }

  @Delete(':id')
  @Roles(Role.SUPER_ADMIN, Role.SCHOOL_ADMIN)
  deleteClass(@Param('id') id: string, @CurrentUser() user: any) {
    return this.classesService.deleteClass(id, user);
  }

  @Post(':id/enroll')
  @Roles(Role.SUPER_ADMIN, Role.SCHOOL_ADMIN)
  enroll(@Param('id') classId: string, @Body() dto: EnrollStudentDto, @CurrentUser() user: any) {
    const studentId = dto.studentProfileId || dto.studentId;
    return this.classesService.enrollStudent(classId, studentId, user);
  }

  @Delete(':id/enroll/:studentProfileId')
  @Roles(Role.SUPER_ADMIN, Role.SCHOOL_ADMIN)
  removeEnrollment(
    @Param('id') classId: string,
    @Param('studentProfileId') studentProfileId: string,
    @CurrentUser() user: any,
  ) {
    return this.classesService.removeEnrollment(classId, studentProfileId, user);
  }

  @Post(':id/assign-teacher')
  @Roles(Role.SUPER_ADMIN, Role.SCHOOL_ADMIN)
  assignTeacher(
    @Param('id') classId: string,
    @Body() body: { teacherProfileId?: string; teacherId?: string; courseId?: string },
    @CurrentUser() user: any,
  ) {
    const teacherId = body.teacherProfileId || body.teacherId;
    return this.classesService.assignTeacher(classId, teacherId, body.courseId, user);
  }

  @Delete(':id/teachers/:classTeacherId')
  @Roles(Role.SUPER_ADMIN, Role.SCHOOL_ADMIN)
  removeTeacherAssignment(
    @Param('id') classId: string,
    @Param('classTeacherId') classTeacherId: string,
    @CurrentUser() user: any,
  ) {
    return this.classesService.removeTeacherAssignment(classId, classTeacherId, user);
  }
}

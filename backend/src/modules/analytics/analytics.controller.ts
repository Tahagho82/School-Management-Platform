import { Controller, Get, Param, Query } from '@nestjs/common';
import { AnalyticsService } from './analytics.service';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Role } from '@prisma/client';

@Controller('analytics')
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  // 0. Student Me Analytics
  @Get('students/me')
  @Roles(Role.STUDENT)
  getMyStudentAnalytics(@CurrentUser() currentUser: any) {
    return this.analyticsService.getStudentAnalytics('me', currentUser);
  }

  @Get('students/me/courses')
  @Roles(Role.STUDENT)
  getMyStudentCourseAnalytics(@CurrentUser() currentUser: any) {
    return this.analyticsService.getStudentCourseAnalytics('me', currentUser);
  }

  @Get('students/me/trends')
  @Roles(Role.STUDENT)
  getMyStudentTrends(
    @Query('days') days: string,
    @CurrentUser() currentUser: any,
  ) {
    return this.analyticsService.getStudentTrends('me', Number(days) || 30, currentUser);
  }

  // 1. Student Overall Analytics
  @Get('students/:id')
  @Roles(
    Role.SUPER_ADMIN,
    Role.SCHOOL_ADMIN,
    Role.VICE_PRINCIPAL,
    Role.TEACHER,
    Role.COUNSELOR,
    Role.STUDENT,
    Role.PARENT,
  )
  getStudentAnalytics(
    @Param('id') id: string,
    @CurrentUser() currentUser: any,
  ) {
    return this.analyticsService.getStudentAnalytics(id, currentUser);
  }

  // 2. Student Course Breakdown
  @Get('students/:id/courses')
  @Roles(
    Role.SUPER_ADMIN,
    Role.SCHOOL_ADMIN,
    Role.VICE_PRINCIPAL,
    Role.TEACHER,
    Role.COUNSELOR,
    Role.STUDENT,
    Role.PARENT,
  )
  getStudentCourseAnalytics(
    @Param('id') id: string,
    @CurrentUser() currentUser: any,
  ) {
    return this.analyticsService.getStudentCourseAnalytics(id, currentUser);
  }

  // 3. Student Trend Timeline
  @Get('students/:id/trends')
  @Roles(
    Role.SUPER_ADMIN,
    Role.SCHOOL_ADMIN,
    Role.VICE_PRINCIPAL,
    Role.TEACHER,
    Role.COUNSELOR,
    Role.STUDENT,
    Role.PARENT,
  )
  getStudentTrends(
    @Param('id') id: string,
    @Query('days') days: string,
    @CurrentUser() currentUser: any,
  ) {
    return this.analyticsService.getStudentTrends(id, Number(days) || 30, currentUser);
  }

  // 4. Exam Analytics
  @Get('exams/:id')
  @Roles(
    Role.SUPER_ADMIN,
    Role.SCHOOL_ADMIN,
    Role.VICE_PRINCIPAL,
    Role.TEACHER,
    Role.COUNSELOR,
  )
  getExamAnalytics(
    @Param('id') id: string,
    @CurrentUser() currentUser: any,
  ) {
    return this.analyticsService.getExamAnalytics(id, currentUser);
  }

  // 5. Assignment Analytics
  @Get('assignments/:id')
  @Roles(
    Role.SUPER_ADMIN,
    Role.SCHOOL_ADMIN,
    Role.VICE_PRINCIPAL,
    Role.TEACHER,
    Role.COUNSELOR,
  )
  getAssignmentAnalytics(
    @Param('id') id: string,
    @CurrentUser() currentUser: any,
  ) {
    return this.analyticsService.getAssignmentAnalytics(id, currentUser);
  }

  // 6. Classes Analytics
  @Get('classes')
  @Roles(
    Role.SUPER_ADMIN,
    Role.SCHOOL_ADMIN,
    Role.VICE_PRINCIPAL,
    Role.TEACHER,
  )
  getClassesAnalyticsList(
    @Query() query: any,
    @CurrentUser() currentUser: any,
  ) {
    return this.analyticsService.getClassesAnalyticsList(query, currentUser);
  }

  @Get('classes/:id')
  @Roles(
    Role.SUPER_ADMIN,
    Role.SCHOOL_ADMIN,
    Role.VICE_PRINCIPAL,
    Role.TEACHER,
  )
  getClassAnalytics(
    @Param('id') id: string,
    @CurrentUser() currentUser: any,
  ) {
    return this.analyticsService.getClassAnalytics(id, currentUser);
  }

  // 7. Courses Analytics
  @Get('courses')
  @Roles(
    Role.SUPER_ADMIN,
    Role.SCHOOL_ADMIN,
    Role.VICE_PRINCIPAL,
    Role.TEACHER,
  )
  getCoursesAnalyticsList(
    @Query() query: any,
    @CurrentUser() currentUser: any,
  ) {
    return this.analyticsService.getCoursesAnalyticsList(query, currentUser);
  }

  @Get('courses/:id')
  @Roles(
    Role.SUPER_ADMIN,
    Role.SCHOOL_ADMIN,
    Role.VICE_PRINCIPAL,
    Role.TEACHER,
  )
  getCourseAnalytics(
    @Param('id') id: string,
    @CurrentUser() currentUser: any,
  ) {
    return this.analyticsService.getCourseAnalytics(id, currentUser);
  }

  // 8. Counselor Analytics
  @Get('counselor/overview')
  @Roles(
    Role.SUPER_ADMIN,
    Role.SCHOOL_ADMIN,
    Role.VICE_PRINCIPAL,
    Role.COUNSELOR,
  )
  getCounselorOverview(@CurrentUser() currentUser: any) {
    return this.analyticsService.getCounselorOverview(currentUser);
  }

  @Get('counselor/students')
  @Roles(
    Role.SUPER_ADMIN,
    Role.SCHOOL_ADMIN,
    Role.VICE_PRINCIPAL,
    Role.COUNSELOR,
  )
  getCounselorStudentsList(
    @Query() query: any,
    @CurrentUser() currentUser: any,
  ) {
    return this.analyticsService.getCounselorStudentsList(query, currentUser);
  }

  // 9. School Overview Analytics
  @Get('school/overview')
  @Roles(
    Role.SUPER_ADMIN,
    Role.SCHOOL_ADMIN,
    Role.VICE_PRINCIPAL,
  )
  getSchoolOverview(@CurrentUser() currentUser: any) {
    return this.analyticsService.getSchoolOverview(currentUser);
  }

  // 10. Super Admin System Overview
  @Get('system/overview')
  @Roles(Role.SUPER_ADMIN)
  getSystemOverview(@CurrentUser() currentUser: any) {
    return this.analyticsService.getSystemOverview(currentUser);
  }
}

import { Controller, Get, Param, Query } from '@nestjs/common';
import { DashboardService } from './dashboard.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { Role } from '@prisma/client';

@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('stats')
  getStats(@CurrentUser() user: any) {
    return this.dashboardService.getStatsForUser(user);
  }

  @Get('progress/:studentId')
  getStudentProgress(@CurrentUser() user: any, @Param('studentId') studentId: string) {
    return this.dashboardService.getStudentProgress(studentId, user);
  }

  // =============================================================
  // PHASE 9.5: MANAGEMENT INTELLIGENCE ROUTES
  // =============================================================

  @Get('management/system')
  @Roles(Role.SUPER_ADMIN)
  getSystemManagement(@CurrentUser() user: any, @Query() query: any) {
    return this.dashboardService.getSystemManagement(user, query);
  }

  @Get('management/school')
  @Roles(Role.SUPER_ADMIN, Role.SCHOOL_ADMIN, Role.VICE_PRINCIPAL)
  getSchoolManagement(@CurrentUser() user: any, @Query() query: any) {
    return this.dashboardService.getSchoolManagement(user, query);
  }

  @Get('management/counselor')
  @Roles(Role.SUPER_ADMIN, Role.SCHOOL_ADMIN, Role.VICE_PRINCIPAL, Role.COUNSELOR)
  getCounselorManagement(@CurrentUser() user: any, @Query() query: any) {
    return this.dashboardService.getCounselorManagement(user, query);
  }

  @Get('management/teacher')
  @Roles(Role.SUPER_ADMIN, Role.SCHOOL_ADMIN, Role.VICE_PRINCIPAL, Role.TEACHER)
  getTeacherManagement(@CurrentUser() user: any, @Query() query: any) {
    return this.dashboardService.getTeacherManagement(user, query);
  }
}

import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
} from '@nestjs/common';
import { AttendanceService } from './attendance.service';
import { BulkAttendanceDto } from './dto/bulk-attendance.dto';
import { QueryAttendanceDto } from './dto/query-attendance.dto';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Role } from '@prisma/client';

@Controller('attendance')
export class AttendanceController {
  constructor(private readonly attendanceService: AttendanceService) {}

  @Get('sessions/:sessionId')
  @Roles(Role.SUPER_ADMIN, Role.SCHOOL_ADMIN, Role.VICE_PRINCIPAL, Role.TEACHER)
  getSessionAttendance(
    @Param('sessionId') sessionId: string,
    @CurrentUser() user: any,
  ) {
    return this.attendanceService.getSessionAttendance(sessionId, user);
  }

  @Post('sessions/:sessionId/bulk')
  @Roles(Role.SUPER_ADMIN, Role.SCHOOL_ADMIN, Role.VICE_PRINCIPAL, Role.TEACHER)
  recordBulkAttendance(
    @Param('sessionId') sessionId: string,
    @Body() dto: BulkAttendanceDto,
    @CurrentUser() user: any,
  ) {
    return this.attendanceService.recordBulkAttendance(sessionId, dto, user);
  }

  @Get('students/:studentId')
  getStudentAttendance(
    @Param('studentId') studentId: string,
    @Query() query: QueryAttendanceDto,
    @CurrentUser() user: any,
  ) {
    return this.attendanceService.getStudentAttendance(studentId, user, query);
  }

  @Get('stats')
  @Roles(Role.SUPER_ADMIN, Role.SCHOOL_ADMIN, Role.VICE_PRINCIPAL, Role.TEACHER)
  getAttendanceStats(
    @Query() query: QueryAttendanceDto,
    @CurrentUser() user: any,
  ) {
    return this.attendanceService.getAttendanceStats(query, user);
  }
}

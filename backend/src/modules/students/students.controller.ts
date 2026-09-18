import { Controller, Get, Param, Query } from '@nestjs/common';
import { StudentsService } from './students.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { Role } from '@prisma/client';
import { GetStudentTimelineDto } from './dto/get-student-timeline.dto';

@Controller('students')
export class StudentsController {
  constructor(private readonly studentsService: StudentsService) {}

  /**
   * Quick self-profile lookup for authenticated students
   */
  @Get('me/profile')
  @Roles(Role.STUDENT)
  getMyProfile(@CurrentUser() currentUser: any) {
    const studentProfileId = currentUser.studentProfile?.id || currentUser.id;
    return this.studentsService.getStudent360Profile(studentProfileId, currentUser);
  }

  /**
   * Quick self-timeline lookup for authenticated students
   */
  @Get('me/timeline')
  @Roles(Role.STUDENT)
  getMyTimeline(
    @Query() query: GetStudentTimelineDto,
    @CurrentUser() currentUser: any,
  ) {
    const studentProfileId = currentUser.studentProfile?.id || currentUser.id;
    return this.studentsService.getStudentTimeline(studentProfileId, query, currentUser);
  }

  /**
   * Comprehensive Student 360 Profile & Academic Core
   */
  @Get(':id/profile')
  @Roles(
    Role.SUPER_ADMIN,
    Role.SCHOOL_ADMIN,
    Role.VICE_PRINCIPAL,
    Role.TEACHER,
    Role.COUNSELOR,
    Role.STUDENT,
    Role.PARENT,
  )
  getStudent360(
    @Param('id') id: string,
    @CurrentUser() currentUser: any,
  ) {
    return this.studentsService.getStudent360Profile(id, currentUser);
  }

  /**
   * Direct Student Profile lookup alias
   */
  @Get(':id')
  @Roles(
    Role.SUPER_ADMIN,
    Role.SCHOOL_ADMIN,
    Role.VICE_PRINCIPAL,
    Role.TEACHER,
    Role.COUNSELOR,
    Role.STUDENT,
    Role.PARENT,
  )
  getStudentById(
    @Param('id') id: string,
    @CurrentUser() currentUser: any,
  ) {
    return this.studentsService.getStudent360Profile(id, currentUser);
  }

  /**
   * Dedicated Paginated Academic Timeline
   */
  @Get(':id/timeline')
  @Roles(
    Role.SUPER_ADMIN,
    Role.SCHOOL_ADMIN,
    Role.VICE_PRINCIPAL,
    Role.TEACHER,
    Role.COUNSELOR,
    Role.STUDENT,
    Role.PARENT,
  )
  getStudentTimeline(
    @Param('id') id: string,
    @Query() query: GetStudentTimelineDto,
    @CurrentUser() currentUser: any,
  ) {
    return this.studentsService.getStudentTimeline(id, query, currentUser);
  }
}

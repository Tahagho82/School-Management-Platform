import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerModule } from '@nestjs/throttler';
import { PrismaModule } from './common/prisma/prisma.module';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard';
import { RolesGuard } from './common/guards/roles.guard';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { SchoolsModule } from './modules/schools/schools.module';
import { ClassesModule } from './modules/classes/classes.module';
import { TasksModule } from './modules/tasks/tasks.module';
import { StudyPlansModule } from './modules/study-plans/study-plans.module';
import { WorkReportsModule } from './modules/work-reports/work-reports.module';
import { AssignmentsModule } from './modules/assignments/assignments.module';
import { DashboardModule } from './modules/dashboard/dashboard.module';
import { ExamsModule } from './modules/exams/exams.module';
import { MediaModule } from './modules/media/media.module';
import { AuditLogsModule } from './modules/audit-logs/audit-logs.module';
import { HealthModule } from './modules/health/health.module';
import { StudentsModule } from './modules/students/students.module';
import { AnalyticsModule } from './modules/analytics/analytics.module';
import { ParentsModule } from './modules/parents/parents.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { SchedulingModule } from './modules/scheduling/scheduling.module';
import { AttendanceModule } from './modules/attendance/attendance.module';
import { AcademicYearsModule } from './modules/academic-years/academic-years.module';
import { LmsModule } from './modules/lms/lms.module';
import { ChatModule } from './modules/chat/chat.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ThrottlerModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => [
        {
          name: 'auth_login',
          ttl: (Number(config.get('AUTH_LOGIN_TTL')) || 60) * 1000,
          limit: Number(config.get('AUTH_LOGIN_LIMIT')) || 10,
        },
        {
          name: 'auth_refresh',
          ttl: (Number(config.get('AUTH_REFRESH_TTL')) || 60) * 1000,
          limit: Number(config.get('AUTH_REFRESH_LIMIT')) || 20,
        },
      ],
    }),
    PrismaModule,
    AuditLogsModule,
    AuthModule,
    UsersModule,
    SchoolsModule,
    ClassesModule,
    AcademicYearsModule,
    TasksModule,
    StudyPlansModule,
    WorkReportsModule,
    AssignmentsModule,
    DashboardModule,
    ExamsModule,
    MediaModule,
    HealthModule,
    StudentsModule,
    AnalyticsModule,
    ParentsModule,
    NotificationsModule,
    SchedulingModule,
    AttendanceModule,
    LmsModule,
    ChatModule,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
    {
      provide: APP_GUARD,
      useClass: RolesGuard,
    },
  ],
})
export class AppModule {}

import { Module } from '@nestjs/common';
import { SchedulingService } from './scheduling.service';
import { SchedulesController, SessionsController } from './scheduling.controller';
import { CalendarController } from './calendar.controller';
import { PrismaModule } from '../../common/prisma/prisma.module';
import { AuditLogsModule } from '../audit-logs/audit-logs.module';

@Module({
  imports: [PrismaModule, AuditLogsModule],
  controllers: [SchedulesController, SessionsController, CalendarController],
  providers: [SchedulingService],
  exports: [SchedulingService],
})
export class SchedulingModule {}

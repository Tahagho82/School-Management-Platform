import { Module } from '@nestjs/common';
import { AcademicYearsController } from './academic-years.controller';
import { GradesController } from './grades.controller';
import { MajorsController } from './majors.controller';
import { AcademicYearsService } from './academic-years.service';
import { PrismaModule } from '../../common/prisma/prisma.module';
import { AuditLogsModule } from '../audit-logs/audit-logs.module';

@Module({
  imports: [PrismaModule, AuditLogsModule],
  controllers: [AcademicYearsController, GradesController, MajorsController],
  providers: [AcademicYearsService],
  exports: [AcademicYearsService],
})
export class AcademicYearsModule {}

import { IsEnum, IsNotEmpty } from 'class-validator';
import { StudyPlanStatus } from '@prisma/client';

export class UpdatePlanStatusDto {
  @IsNotEmpty({ message: 'وضعیت برنامه الزامی است' })
  @IsEnum(StudyPlanStatus, { message: 'وضعیت برنامه نامعتبر است (DRAFT, ACTIVE, COMPLETED, ARCHIVED)' })
  status: StudyPlanStatus;
}

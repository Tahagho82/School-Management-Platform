import { IsDateString, IsEnum, IsOptional, IsString } from 'class-validator';
import { StudyPlanStatus } from '@prisma/client';

export class UpdateStudyPlanDto {
  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsDateString({}, { message: 'فرمت تاریخ شروع نامعتبر است' })
  startDate?: string;

  @IsOptional()
  @IsDateString({}, { message: 'فرمت تاریخ پایان نامعتبر است' })
  endDate?: string;

  @IsOptional()
  @IsEnum(StudyPlanStatus, { message: 'وضعیت برنامه نامعتبر است' })
  status?: StudyPlanStatus;

  @IsOptional()
  @IsString()
  notes?: string;
}

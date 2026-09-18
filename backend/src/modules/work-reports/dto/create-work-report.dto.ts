import { IsDateString, IsEnum, IsInt, IsNotEmpty, IsOptional, IsString, Min } from 'class-validator';
import { WorkReportStatus } from '@prisma/client';

export class CreateWorkReportDto {
  @IsNotEmpty({ message: 'عنوان فعالیت الزامی است' })
  @IsString()
  activity: string;

  @IsNotEmpty({ message: 'ساعت شروع الزامی است' })
  @IsString()
  startTime: string; // e.g. "16:00"

  @IsNotEmpty({ message: 'ساعت پایان الزامی است' })
  @IsString()
  endTime: string; // e.g. "17:30"

  @IsNotEmpty({ message: 'مدت زمان به دقیقه الزامی است' })
  @IsInt()
  @Min(1)
  durationMinutes: number;

  @IsOptional()
  @IsDateString({}, { message: 'فرمت تاریخ گزارش نامعتبر است' })
  reportDate?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsEnum(WorkReportStatus)
  status?: WorkReportStatus;

  @IsOptional()
  @IsString()
  notes?: string;

  @IsOptional()
  @IsString()
  studyPlanItemId?: string;
}

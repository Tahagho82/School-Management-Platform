import { IsDateString, IsEnum, IsInt, IsOptional, IsString, Min } from 'class-validator';
import { WorkReportStatus } from '@prisma/client';

export class UpdateWorkReportDto {
  @IsOptional()
  @IsString()
  activity?: string;

  @IsOptional()
  @IsString()
  startTime?: string;

  @IsOptional()
  @IsString()
  endTime?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  durationMinutes?: number;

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
}

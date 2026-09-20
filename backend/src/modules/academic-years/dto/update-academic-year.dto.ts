import { IsString, IsOptional, IsEnum, IsBoolean, IsDateString } from 'class-validator';
import { AcademicYearStatus } from '@prisma/client';

export class UpdateAcademicYearDto {
  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  code?: string;

  @IsOptional()
  @IsDateString({}, { message: 'فرمت تاریخ شروع نامعتبر است' })
  startDate?: string;

  @IsOptional()
  @IsDateString({}, { message: 'فرمت تاریخ پایان نامعتبر است' })
  endDate?: string;

  @IsOptional()
  @IsEnum(AcademicYearStatus, { message: 'وضعیت سال تحصیلی نامعتبر است' })
  status?: AcademicYearStatus;

  @IsOptional()
  @IsBoolean()
  isCurrent?: boolean;
}

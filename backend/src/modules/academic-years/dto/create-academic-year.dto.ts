import { IsString, IsNotEmpty, IsOptional, IsEnum, IsBoolean, IsDateString } from 'class-validator';
import { AcademicYearStatus } from '@prisma/client';

export class CreateAcademicYearDto {
  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsString()
  name?: string;

  @IsString()
  @IsNotEmpty({ message: 'کد سال تحصیلی الزامی است' })
  code: string;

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

  @IsOptional()
  @IsString()
  schoolId?: string;
}


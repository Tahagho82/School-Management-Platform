import { IsArray, IsDateString, IsEnum, IsNotEmpty, IsOptional, IsString, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { StudyPlanStatus } from '@prisma/client';
import { AddPlanItemDto } from './add-plan-item.dto';

export class CreateStudyPlanDto {
  @IsNotEmpty({ message: 'عنوان برنامه الزامی است' })
  @IsString()
  title: string;

  @IsNotEmpty({ message: 'شناسه دانش‌آموز الزامی است' })
  @IsString()
  studentProfileId: string;

  @IsNotEmpty({ message: 'تاریخ شروع الزامی است' })
  @IsDateString({}, { message: 'فرمت تاریخ شروع نامعتبر است' })
  startDate: string;

  @IsNotEmpty({ message: 'تاریخ پایان الزامی است' })
  @IsDateString({}, { message: 'فرمت تاریخ پایان نامعتبر است' })
  endDate: string;

  @IsOptional()
  @IsEnum(StudyPlanStatus, { message: 'وضعیت برنامه نامعتبر است' })
  status?: StudyPlanStatus;

  @IsOptional()
  @IsString()
  notes?: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AddPlanItemDto)
  items?: AddPlanItemDto[];
}

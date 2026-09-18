import { IsBoolean, IsEnum, IsInt, IsNotEmpty, IsOptional, IsString, Max, Min } from 'class-validator';
import { TaskPriority } from '@prisma/client';

export class AddPlanItemDto {
  @IsNotEmpty({ message: 'عنوان مبحث الزامی است' })
  @IsString()
  title: string;

  @IsNotEmpty({ message: 'نام درس الزامی است' })
  @IsString()
  subject: string;

  @IsOptional()
  @IsString()
  courseId?: string;

  @IsOptional()
  @IsString()
  activityType?: string; // e.g. "مطالعه", "تست‌زنی", "خلاصه‌نویسی", "حل تمرین"

  @IsNotEmpty({ message: 'روز هفته الزامی است (۰ تا ۶)' })
  @IsInt()
  @Min(0)
  @Max(6)
  dayOfWeek: number; // 0=Saturday, 1=Sunday, ..., 6=Friday

  @IsOptional()
  @IsString()
  scheduledTime?: string; // e.g. "16:00"

  @IsOptional()
  @IsString()
  scheduledDate?: string; // e.g. "2026-09-17"

  @IsOptional()
  @IsInt()
  @Min(10)
  durationMinutes?: number;

  @IsOptional()
  @IsEnum(TaskPriority)
  priority?: TaskPriority;

  @IsOptional()
  @IsBoolean()
  isCompleted?: boolean;

  @IsOptional()
  @IsEnum(['TODO', 'IN_PROGRESS', 'COMPLETED', 'MISSED'])
  status?: any;

  @IsOptional()
  @IsString()
  notes?: string;
}

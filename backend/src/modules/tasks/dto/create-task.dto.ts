import { IsDateString, IsEnum, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { TaskPriority, TaskStatus } from '@prisma/client';

export class CreateTaskDto {
  @IsNotEmpty({ message: 'عنوان تسک الزامی است' })
  @IsString()
  title: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsNotEmpty({ message: 'شخص محول‌الیه الزامی است' })
  @IsString()
  assigneeId: string;

  @IsOptional()
  @IsEnum(TaskPriority, { message: 'اولویت نامعتبر است' })
  priority?: TaskPriority;

  @IsOptional()
  @IsDateString({}, { message: 'مهلت انجام نامعتبر است' })
  dueDate?: string;

  @IsOptional()
  @IsString()
  schoolId?: string;
}

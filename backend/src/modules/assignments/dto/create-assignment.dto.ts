import { IsDateString, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateAssignmentDto {
  @IsNotEmpty({ message: 'شناسه کلاس الزامی است' })
  @IsString()
  classId: string;

  @IsNotEmpty({ message: 'عنوان تکلیف الزامی است' })
  @IsString()
  title: string;

  @IsNotEmpty({ message: 'شرح تکلیف الزامی است' })
  @IsString()
  description: string;

  @IsOptional()
  @IsDateString({}, { message: 'مهلت تحویل نامعتبر است' })
  dueDate?: string;

  @IsOptional()
  @IsString()
  courseId?: string;

  @IsOptional()
  @IsString()
  status?: string;

  @IsOptional()
  @IsString()
  workspaceId?: string;

  @IsOptional()
  @IsString()
  lessonId?: string;
}

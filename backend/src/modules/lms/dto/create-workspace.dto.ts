import { IsBoolean, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateWorkspaceDto {
  @IsNotEmpty({ message: 'شناسه کلاس الزامی است' })
  @IsString()
  classId: string;

  @IsNotEmpty({ message: 'شناسه درس الزامی است' })
  @IsString()
  courseId: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  syllabus?: string;

  @IsOptional()
  @IsBoolean()
  isPublished?: boolean;
}

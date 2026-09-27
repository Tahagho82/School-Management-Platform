import { IsBoolean, IsInt, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateLessonDto {
  @IsNotEmpty({ message: 'شناسه فصل الزامی است' })
  @IsString()
  moduleId: string;

  @IsNotEmpty({ message: 'عنوان جلسه/درس الزامی است' })
  @IsString()
  title: string;

  @IsOptional()
  @IsString()
  content?: string;

  @IsOptional()
  @IsInt()
  orderIndex?: number;

  @IsOptional()
  @IsBoolean()
  isPublished?: boolean;
}

import { IsArray, IsBoolean, IsEnum, IsNotEmpty, IsNumber, IsOptional, IsString, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { QuestionDifficulty, QuestionType } from '@prisma/client';

export class QuestionOptionDto {
  @IsNotEmpty({ message: 'متن گزینه الزامی است' })
  @IsString()
  text: string;

  @IsBoolean()
  isCorrect: boolean;

  @IsOptional()
  @IsNumber()
  orderIndex?: number;

  @IsOptional()
  @IsString()
  explanation?: string;

  @IsOptional()
  @IsString()
  mediaId?: string;
}

export class QuestionMediaAttachmentDto {
  @IsNotEmpty()
  @IsString()
  mediaId: string;

  @IsOptional()
  @IsString()
  purpose?: string;

  @IsOptional()
  @IsNumber()
  order?: number;
}

export class CreateQuestionDto {
  @IsNotEmpty({ message: 'عنوان سوال الزامی است' })
  @IsString()
  title: string;

  @IsNotEmpty({ message: 'متن/محتوای سوال الزامی است' })
  @IsString()
  content: string;

  @IsEnum(QuestionType, { message: 'نوع سوال نامعتبر است' })
  type: QuestionType;

  @IsOptional()
  @IsEnum(QuestionDifficulty, { message: 'سطح دشواری نامعتبر است' })
  difficulty?: QuestionDifficulty;

  @IsOptional()
  @IsNumber()
  defaultScore?: number;

  @IsOptional()
  @IsString()
  courseId?: string;

  @IsOptional()
  @IsString()
  schoolId?: string;

  @IsOptional()
  @IsString()
  explanation?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => QuestionOptionDto)
  options?: QuestionOptionDto[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => QuestionMediaAttachmentDto)
  media?: QuestionMediaAttachmentDto[];
}

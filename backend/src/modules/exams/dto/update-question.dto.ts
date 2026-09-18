import { IsArray, IsEnum, IsNumber, IsOptional, IsString, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { QuestionDifficulty, QuestionType } from '@prisma/client';
import { QuestionOptionDto, QuestionMediaAttachmentDto } from './create-question.dto';

export class UpdateQuestionDto {
  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsString()
  content?: string;

  @IsOptional()
  @IsEnum(QuestionType, { message: 'نوع سوال نامعتبر است' })
  type?: QuestionType;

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

import { IsArray, IsNotEmpty, IsNumber, IsOptional, IsString, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

export class AnswerGradeItemDto {
  @IsNotEmpty({ message: 'شناسه پاسخ الزامی است' })
  @IsString()
  studentAnswerId: string;

  @IsNotEmpty({ message: 'نمره الزامی است' })
  @IsNumber()
  score: number;

  @IsOptional()
  @IsString()
  teacherFeedback?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  feedbackMediaIds?: string[];
}

export class GradeAttemptDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AnswerGradeItemDto)
  grades: AnswerGradeItemDto[];

  @IsOptional()
  @IsString()
  teacherNotes?: string;
}

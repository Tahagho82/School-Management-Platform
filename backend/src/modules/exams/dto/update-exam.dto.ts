import { IsBoolean, IsDateString, IsEnum, IsNumber, IsOptional, IsString } from 'class-validator';
import { ExamStatus, ExamType } from '@prisma/client';

export class UpdateExamDto {
  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  courseId?: string;

  @IsOptional()
  @IsString()
  classId?: string;

  @IsOptional()
  @IsString()
  teacherId?: string;

  @IsOptional()
  @IsEnum(ExamType, { message: 'نوع آزمون نامعتبر است' })
  type?: ExamType;

  @IsOptional()
  @IsEnum(ExamStatus, { message: 'وضعیت آزمون نامعتبر است' })
  status?: ExamStatus;

  @IsOptional()
  @IsNumber()
  durationMinutes?: number;

  @IsOptional()
  @IsNumber()
  totalScore?: number;

  @IsOptional()
  @IsNumber()
  passingScore?: number;

  @IsOptional()
  @IsDateString({}, { message: 'زمان شروع آزمون نامعتبر است' })
  startAt?: string;

  @IsOptional()
  @IsDateString({}, { message: 'زمان پایان آزمون نامعتبر است' })
  endAt?: string;

  @IsOptional()
  @IsBoolean()
  shuffleQuestions?: boolean;

  @IsOptional()
  @IsBoolean()
  shuffleOptions?: boolean;

  @IsOptional()
  @IsBoolean()
  showResultsImmediately?: boolean;

  @IsOptional()
  @IsBoolean()
  allowReview?: boolean;

  @IsOptional()
  @IsNumber()
  maxAttempts?: number;
}

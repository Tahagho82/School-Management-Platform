import { IsBoolean, IsDateString, IsEnum, IsNotEmpty, IsNumber, IsOptional, IsString } from 'class-validator';
import { ExamType } from '@prisma/client';

export class CreateExamDto {
  @IsNotEmpty({ message: 'عنوان آزمون الزامی است' })
  @IsString()
  title: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsNotEmpty({ message: 'شناسه درس الزامی است' })
  @IsString()
  courseId: string;

  @IsNotEmpty({ message: 'شناسه کلاس الزامی است' })
  @IsString()
  classId: string;

  @IsOptional()
  @IsString()
  teacherId?: string;

  @IsOptional()
  @IsString()
  schoolId?: string;

  @IsOptional()
  @IsEnum(ExamType, { message: 'نوع آزمون نامعتبر است' })
  type?: ExamType;

  @IsOptional()
  @IsNumber()
  durationMinutes?: number;

  @IsOptional()
  @IsNumber()
  totalScore?: number;

  @IsOptional()
  @IsNumber()
  passingScore?: number;

  @IsNotEmpty({ message: 'زمان شروع آزمون الزامی است' })
  @IsDateString({}, { message: 'زمان شروع آزمون نامعتبر است' })
  startAt: string;

  @IsNotEmpty({ message: 'زمان پایان آزمون الزامی است' })
  @IsDateString({}, { message: 'زمان پایان آزمون نامعتبر است' })
  endAt: string;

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

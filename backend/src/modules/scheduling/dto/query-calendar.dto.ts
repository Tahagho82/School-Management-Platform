import { IsNotEmpty, IsDateString, IsOptional, IsString } from 'class-validator';

export class QueryCalendarDto {
  @IsNotEmpty()
  @IsDateString()
  startDate: string;

  @IsNotEmpty()
  @IsDateString()
  endDate: string;

  @IsOptional()
  @IsString()
  classId?: string;

  @IsOptional()
  @IsString()
  courseId?: string;

  @IsOptional()
  @IsString()
  teacherId?: string;

  @IsOptional()
  @IsString()
  type?: 'ALL' | 'CLASS_SESSION' | 'EXAM' | 'TASK';

  @IsOptional()
  @IsString()
  schoolId?: string;
}

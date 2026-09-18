import { IsEnum, IsNumber, IsOptional, IsString, Max, Min } from 'class-validator';
import { AssignmentStatus } from '@prisma/client';

export class GradeSubmissionDto {
  @IsOptional()
  @IsEnum(AssignmentStatus)
  status?: AssignmentStatus;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(20)
  score?: number;

  @IsOptional()
  @IsString()
  feedback?: string;

  @IsOptional()
  @IsString()
  teacherComment?: string;
}

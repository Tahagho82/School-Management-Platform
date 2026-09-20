import { IsOptional, IsString } from 'class-validator';

export class EnrollStudentDto {
  @IsOptional()
  @IsString()
  studentProfileId?: string;

  @IsOptional()
  @IsString()
  studentId?: string;
}

import { IsNotEmpty, IsDateString, IsOptional, IsString } from 'class-validator';

export class GenerateSessionsDto {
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
  academicYear?: string;

  @IsOptional()
  @IsString()
  schoolId?: string;
}

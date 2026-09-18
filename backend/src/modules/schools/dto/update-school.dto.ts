import { IsBoolean, IsInt, IsOptional, IsString, Min } from 'class-validator';

export class UpdateSchoolDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  code?: string;

  @IsOptional()
  @IsString()
  address?: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  maxStudents?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  maxTeachers?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  maxCounselors?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  maxVicePrincipals?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  maxUsers?: number;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

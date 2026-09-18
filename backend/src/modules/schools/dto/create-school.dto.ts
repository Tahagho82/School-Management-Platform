import { IsBoolean, IsInt, IsNotEmpty, IsOptional, IsString, Min } from 'class-validator';

export class CreateSchoolDto {
  @IsNotEmpty({ message: 'نام مدرسه الزامی است' })
  @IsString()
  name: string;

  @IsNotEmpty({ message: 'کد مدرسه الزامی است' })
  @IsString()
  code: string;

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

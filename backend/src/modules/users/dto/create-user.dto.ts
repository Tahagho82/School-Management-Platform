import { IsEnum, IsNotEmpty, IsOptional, IsString, MinLength } from 'class-validator';
import { Role } from '@prisma/client';

export class CreateUserDto {
  @IsNotEmpty({ message: 'نام کاربری الزامی است' })
  @IsString()
  username: string;

  @IsNotEmpty({ message: 'کلمه عبور الزامی است' })
  @IsString()
  @MinLength(6, { message: 'کلمه عبور باید حداقل ۶ نویسه باشد' })
  password: string;

  @IsNotEmpty({ message: 'نام الزامی است' })
  @IsString()
  firstName: string;

  @IsNotEmpty({ message: 'نام خانوادگی الزامی است' })
  @IsString()
  lastName: string;

  @IsEnum(Role, { message: 'نقش کاربری نامعتبر است' })
  role: Role;

  @IsOptional()
  @IsString()
  email?: string;

  @IsOptional()
  @IsString()
  nationalCode?: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsString()
  schoolId?: string;

  // Student profile fields
  @IsOptional()
  @IsString()
  gradeLevel?: string;

  @IsOptional()
  @IsString()
  major?: string;

  @IsOptional()
  @IsString()
  studentNumber?: string;

  @IsOptional()
  @IsString()
  counselorId?: string;

  // Teacher profile fields
  @IsOptional()
  @IsString()
  specialization?: string;

  @IsOptional()
  @IsString()
  employeeCode?: string;

  @IsOptional()
  @IsString()
  degree?: string;

  // Counselor profile fields
  @IsOptional()
  @IsString()
  roomNumber?: string;
}

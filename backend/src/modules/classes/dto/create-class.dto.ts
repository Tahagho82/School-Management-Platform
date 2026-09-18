import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateClassDto {
  @IsNotEmpty({ message: 'نام کلاس الزامی است' })
  @IsString()
  name: string;

  @IsNotEmpty({ message: 'پایه تحصیلی الزامی است' })
  @IsString()
  gradeLevel: string;

  @IsNotEmpty({ message: 'سال تحصیلی الزامی است' })
  @IsString()
  academicYear: string;

  @IsOptional()
  @IsString()
  schoolId?: string;

  @IsOptional()
  @IsString()
  teacherId?: string;
}

import { IsString, IsNotEmpty, IsOptional, IsInt, IsBoolean } from 'class-validator';

export class CreateGradeDto {
  @IsString()
  @IsNotEmpty({ message: 'نام پایه تحصیلی الزامی است' })
  name: string;

  @IsString()
  @IsNotEmpty({ message: 'کد پایه تحصیلی الزامی است' })
  code: string;

  @IsOptional()
  @IsInt({ message: 'ترتیب پایه باید عدد صحیح باشد' })
  orderIndex?: number;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsString()
  schoolId?: string;
}

export class UpdateGradeDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  code?: string;

  @IsOptional()
  @IsInt({ message: 'ترتیب پایه باید عدد صحیح باشد' })
  orderIndex?: number;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

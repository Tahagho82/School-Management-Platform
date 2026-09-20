import { IsString, IsNotEmpty, IsOptional, IsBoolean } from 'class-validator';

export class CreateMajorDto {
  @IsString()
  @IsNotEmpty({ message: 'نام رشته تحصیلی الزامی است' })
  name: string;

  @IsString()
  @IsNotEmpty({ message: 'کد رشته تحصیلی الزامی است' })
  code: string;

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

export class UpdateMajorDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  code?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

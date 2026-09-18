import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsEmail,
  MinLength,
  IsEnum,
  IsBoolean,
} from 'class-validator';
import { ParentRelationship } from '@prisma/client';

export class CreateParentDto {
  @IsString({ message: 'نام کاربری الزامی است' })
  @IsNotEmpty({ message: 'نام کاربری نمی‌تواند خالی باشد' })
  username: string;

  @IsString({ message: 'کلمه عبور الزامی است' })
  @MinLength(6, { message: 'کلمه عبور باید حداقل ۶ کاراکتر باشد' })
  password: string;

  @IsString({ message: 'نام الزامی است' })
  @IsNotEmpty({ message: 'نام نمی‌تواند خالی باشد' })
  firstName: string;

  @IsString({ message: 'نام خانوادگی الزامی است' })
  @IsNotEmpty({ message: 'نام خانوادگی نمی‌تواند خالی باشد' })
  lastName: string;

  @IsOptional()
  @IsEmail({}, { message: 'ایمیل نامعتبر است' })
  email?: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsString()
  nationalCode?: string;

  @IsOptional()
  @IsString()
  studentId?: string;

  @IsOptional()
  @IsEnum(ParentRelationship, { message: 'نوع نسبت والد نامعتبر است' })
  relationship?: ParentRelationship = ParentRelationship.OTHER;

  @IsOptional()
  @IsBoolean()
  isPrimary?: boolean = false;
}

import { IsString, IsNotEmpty, IsOptional, IsEnum, IsBoolean, IsDateString, IsNumber } from 'class-validator';
import { TermStatus } from '@prisma/client';

export class CreateTermDto {
  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsString()
  name?: string;

  @IsString()
  @IsNotEmpty({ message: 'کد ترم الزامی است' })
  code: string;

  @IsOptional()
  @IsNumber()
  termNumber?: number;

  @IsOptional()
  @IsDateString({}, { message: 'فرمت تاریخ شروع نامعتبر است' })
  startDate?: string;

  @IsOptional()
  @IsDateString({}, { message: 'فرمت تاریخ پایان نامعتبر است' })
  endDate?: string;

  @IsOptional()
  @IsEnum(TermStatus, { message: 'وضعیت ترم نامعتبر است' })
  status?: TermStatus;

  @IsOptional()
  @IsBoolean()
  isCurrent?: boolean;
}

export class UpdateTermDto {
  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsNumber()
  termNumber?: number;

  @IsOptional()
  @IsString()
  code?: string;

  @IsOptional()
  @IsDateString({}, { message: 'فرمت تاریخ شروع نامعتبر است' })
  startDate?: string;

  @IsOptional()
  @IsDateString({}, { message: 'فرمت تاریخ پایان نامعتبر است' })
  endDate?: string;

  @IsOptional()
  @IsEnum(TermStatus, { message: 'وضعیت ترم نامعتبر است' })
  status?: TermStatus;

  @IsOptional()
  @IsBoolean()
  isCurrent?: boolean;
}

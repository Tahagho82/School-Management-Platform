import { IsString, IsNotEmpty, IsOptional, IsEnum, IsBoolean } from 'class-validator';
import { ParentRelationship } from '@prisma/client';

export class LinkParentDto {
  @IsString({ message: 'شناسه دانش‌آموز الزامی است' })
  @IsNotEmpty({ message: 'شناسه دانش‌آموز نمی‌تواند خالی باشد' })
  studentId: string;

  @IsOptional()
  @IsEnum(ParentRelationship, { message: 'نوع نسبت والد نامعتبر است' })
  relationship?: ParentRelationship = ParentRelationship.OTHER;

  @IsOptional()
  @IsBoolean()
  isPrimary?: boolean = false;
}

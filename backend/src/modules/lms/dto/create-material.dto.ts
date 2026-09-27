import { IsEnum, IsInt, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { MaterialType } from '@prisma/client';

export class CreateMaterialDto {
  @IsNotEmpty({ message: 'شناسه جلسه الزامی است' })
  @IsString()
  lessonId: string;

  @IsNotEmpty({ message: 'عنوان محتوا الزامی است' })
  @IsString()
  title: string;

  @IsNotEmpty({ message: 'نوع محتوا الزامی است' })
  @IsEnum(MaterialType, { message: 'نوع محتوا نامعتبر است' })
  type: MaterialType;

  @IsOptional()
  @IsString()
  content?: string;

  @IsOptional()
  @IsString()
  url?: string;

  @IsOptional()
  @IsString()
  mediaId?: string;

  @IsOptional()
  @IsInt()
  orderIndex?: number;
}

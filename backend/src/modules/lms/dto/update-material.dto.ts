import { IsEnum, IsInt, IsOptional, IsString } from 'class-validator';
import { MaterialType } from '@prisma/client';

export class UpdateMaterialDto {
  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsEnum(MaterialType, { message: 'نوع محتوا نامعتبر است' })
  type?: MaterialType;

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

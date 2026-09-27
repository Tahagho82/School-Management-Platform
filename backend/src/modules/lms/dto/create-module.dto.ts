import { IsBoolean, IsInt, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateModuleDto {
  @IsNotEmpty({ message: 'شناسه فضای آموزشی الزامی است' })
  @IsString()
  workspaceId: string;

  @IsNotEmpty({ message: 'عنوان فصل/پودمان الزامی است' })
  @IsString()
  title: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsInt()
  orderIndex?: number;

  @IsOptional()
  @IsBoolean()
  isPublished?: boolean;
}

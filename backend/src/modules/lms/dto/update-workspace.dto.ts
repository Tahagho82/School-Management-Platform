import { IsBoolean, IsOptional, IsString } from 'class-validator';

export class UpdateWorkspaceDto {
  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  syllabus?: string;

  @IsOptional()
  @IsBoolean()
  isPublished?: boolean;
}

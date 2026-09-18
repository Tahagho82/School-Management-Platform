import { IsEnum, IsInt, IsOptional, IsString, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { MediaAttachmentPurpose } from '@prisma/client';

export class UploadMediaDto {
  @IsOptional()
  @IsEnum(MediaAttachmentPurpose)
  purpose?: MediaAttachmentPurpose;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  order?: number;

  @IsOptional()
  @IsString()
  questionId?: string;

  @IsOptional()
  @IsString()
  questionOptionId?: string;

  @IsOptional()
  @IsString()
  studentAnswerId?: string;

  @IsOptional()
  @IsString()
  examAttemptId?: string;

  @IsOptional()
  @IsString()
  examQuestionId?: string;
}

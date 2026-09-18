import { IsOptional, IsString } from 'class-validator';

export class GetStudentTimelineDto {
  @IsOptional()
  @IsString()
  page?: string;

  @IsOptional()
  @IsString()
  limit?: string;

  @IsOptional()
  @IsString()
  type?: string;
}

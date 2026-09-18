import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class SubmitAssignmentDto {
  @IsNotEmpty({ message: 'متن پاسخ الزامی است' })
  @IsString()
  content: string;

  @IsOptional()
  @IsString()
  fileUrl?: string;
}

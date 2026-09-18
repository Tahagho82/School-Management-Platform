import { IsNotEmpty, IsString } from 'class-validator';

export class EnrollStudentDto {
  @IsNotEmpty({ message: 'شناسه دانش‌آموز الزامی است' })
  @IsString()
  studentProfileId: string;
}

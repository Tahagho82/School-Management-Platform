import { IsEnum, IsNotEmpty } from 'class-validator';
import { TaskStatus } from '@prisma/client';

export class UpdateTaskStatusDto {
  @IsNotEmpty({ message: 'وضعیت تسک الزامی است' })
  @IsEnum(TaskStatus, { message: 'وضعیت نامعتبر است' })
  status: TaskStatus;
}

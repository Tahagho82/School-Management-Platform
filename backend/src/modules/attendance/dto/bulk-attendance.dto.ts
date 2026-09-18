import { IsArray, ValidateNested, IsOptional, IsBoolean } from 'class-validator';
import { Type } from 'class-transformer';
import { AttendanceItemDto } from './record-attendance.dto';

export class BulkAttendanceDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AttendanceItemDto)
  records: AttendanceItemDto[];

  @IsOptional()
  @IsBoolean()
  markSessionCompleted?: boolean;
}

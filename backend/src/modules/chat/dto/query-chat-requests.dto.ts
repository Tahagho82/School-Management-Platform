import { IsEnum, IsOptional, IsString } from 'class-validator';
import { ChatRequestStatus } from '@prisma/client';

export class QueryChatRequestsDto {
  @IsOptional()
  @IsEnum(ChatRequestStatus)
  status?: ChatRequestStatus;

  @IsOptional()
  @IsString()
  search?: string;
}

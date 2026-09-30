import { IsEnum, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export enum ChatResponseStatus {
  ACCEPTED = 'ACCEPTED',
  REJECTED = 'REJECTED',
}

export class RespondChatRequestDto {
  @IsNotEmpty({ message: 'وضعیت پاسخ الزامی است' })
  @IsEnum(ChatResponseStatus, { message: 'وضعیت پاسخ باید ACCEPTED یا REJECTED باشد' })
  status: ChatResponseStatus;

  @IsOptional()
  @IsString()
  responseNote?: string;
}

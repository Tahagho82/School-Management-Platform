import { IsNotEmpty, IsString } from 'class-validator';

export class SendChatMessageDto {
  @IsNotEmpty({ message: 'متن پیام نمی‌تواند خالی باشد' })
  @IsString()
  content: string;
}

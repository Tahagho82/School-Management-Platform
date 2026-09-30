import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateChatRequestDto {
  @IsNotEmpty({ message: 'شناسه گیرنده الزامی است' })
  @IsString()
  receiverId: string;

  @IsNotEmpty({ message: 'موضوع درخواست گفتگو الزامی است' })
  @IsString()
  subject: string;

  @IsOptional()
  @IsString()
  message?: string;
}

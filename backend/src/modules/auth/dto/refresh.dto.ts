import { IsNotEmpty, IsString } from 'class-validator';

export class RefreshDto {
  @IsNotEmpty({ message: 'رفرش توکن الزامی است' })
  @IsString()
  refreshToken: string;
}

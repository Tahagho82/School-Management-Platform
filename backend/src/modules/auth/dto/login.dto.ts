import { IsNotEmpty, IsString } from 'class-validator';

export class LoginDto {
  @IsNotEmpty({ message: 'نام کاربری یا ایمیل الزامی است' })
  @IsString()
  username: string;

  @IsNotEmpty({ message: 'کلمه عبور الزامی است' })
  @IsString()
  password: string;
}

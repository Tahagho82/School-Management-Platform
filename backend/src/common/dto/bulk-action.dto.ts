import { IsArray, ArrayNotEmpty, ArrayMaxSize, IsString } from 'class-validator';

export class BulkActionDto {
  @IsArray({ message: 'لیست شناسه‌ها باید به صورت آرایه ارسال شود' })
  @ArrayNotEmpty({ message: 'حداقل یک شناسه باید برای عملیات گروهی انتخاب شود' })
  @ArrayMaxSize(100, { message: 'حداکثر ۱۰۰ مورد در هر عملیات گروهی مجاز است' })
  @IsString({ each: true, message: 'تمام شناسه‌ها باید رشته معتبر باشند' })
  ids: string[];
}

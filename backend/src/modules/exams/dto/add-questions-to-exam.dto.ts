import { IsArray, IsNotEmpty, IsNumber, IsOptional, IsString, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { CreateQuestionDto } from './create-question.dto';

export class ExamQuestionItemDto {
  @IsOptional()
  @IsString()
  questionId?: string;

  @IsOptional()
  @IsNumber()
  orderIndex?: number;

  @IsNotEmpty({ message: 'نمره سوال الزامی است' })
  @IsNumber()
  score: number;

  @IsOptional()
  @ValidateNested()
  @Type(() => CreateQuestionDto)
  customQuestion?: CreateQuestionDto;
}

export class AddQuestionsToExamDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ExamQuestionItemDto)
  questions: ExamQuestionItemDto[];
}

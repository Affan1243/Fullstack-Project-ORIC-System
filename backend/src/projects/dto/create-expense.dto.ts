import { amount } from './amount.decorator';
import { text } from './text.decorator';
import { date } from './date.decorator';
import {Matches} from 'class-validator'

export class CreateExpenseDto {
  @amount() amount!: number;
  @text(80) category!: string;
  @text(2000)
  @Matches(/\p{L}/u, { message: 'Description must contain letters, not only numbers or symbols' })
  description!: string;
  @date() spentOn!: string;
}

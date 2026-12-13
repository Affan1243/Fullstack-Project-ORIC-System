import { applyDecorators } from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';
import { IsNumber, Max, Min } from 'class-validator';

export const amount = () => applyDecorators(
  ApiProperty({ minimum: 0.01, maximum: 9999999999.99 }), IsNumber({ maxDecimalPlaces: 2 }), Min(0.01), Max(9999999999.99),
);

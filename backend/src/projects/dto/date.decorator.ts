import { applyDecorators } from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';
import { IsISO8601, Matches } from 'class-validator';

export const date = () => applyDecorators(
  ApiProperty({ format: 'date' }), Matches(/^(?!0000)\d{4}-\d{2}-\d{2}$/), IsISO8601({ strict: true }),
);

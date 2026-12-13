import { applyDecorators } from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsString, Matches, MaxLength, MinLength } from 'class-validator';
import { trim } from './trim';

export const text = (length: number) => applyDecorators(
  ApiProperty({ maxLength: length }), Transform(trim), IsString(), MinLength(1), MaxLength(length), Matches(/^[^\u0000]*$/),
);

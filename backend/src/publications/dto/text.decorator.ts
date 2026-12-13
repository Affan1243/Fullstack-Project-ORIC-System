import { applyDecorators } from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsString, Matches, MaxLength, MinLength } from 'class-validator';
import { trim } from './trim';

export const text = (maxLength: number) => applyDecorators(
  ApiProperty({ maxLength }), Transform(trim), IsString(), MinLength(1), MaxLength(maxLength), Matches(/^[^\u0000]*$/),
);

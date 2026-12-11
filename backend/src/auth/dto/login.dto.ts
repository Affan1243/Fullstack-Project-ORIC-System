import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEmail, IsString, MaxLength, MinLength, Validate } from 'class-validator';
import { BcryptLength } from './bcrypt-length.validator';

export class LoginDto {
  @ApiProperty({ example: 'researcher@researchhub.edu', maxLength: 254 })
  @Transform(({ value }) => typeof value === 'string' ? value.trim().toLowerCase() : value)
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @ApiProperty({ format: 'password', maxLength: 72 })
  @IsString()
  @MinLength(1)
  @Validate(BcryptLength)
  password!: string;
}

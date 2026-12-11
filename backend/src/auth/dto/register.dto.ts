import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsString, MaxLength, MinLength, Matches, Validate } from 'class-validator';
import { LoginDto } from './login.dto';
import { BcryptLength } from './bcrypt-length.validator';

export class RegisterDto extends LoginDto {
  @ApiProperty({ example: 'Amina', minLength: 1, maxLength: 60 })
  @Transform(({ value }) => typeof value === 'string' ? value.trim() : value)
  @IsString()
  @MinLength(1)
  @MaxLength(60)
  @Matches(/^[\p{L}\p{M}][\p{L}\p{M}' .’-]*$/u, {
  message: 'First name can only contain letters, spaces, hyphens, apostrophes and periods',
})
  firstName!: string;

  @ApiProperty({ example: 'Khan', minLength: 1, maxLength: 60 })
  @Transform(({ value }) => typeof value === 'string' ? value.trim() : value)
  @IsString()
  @MinLength(1)
  @MaxLength(60)
  @Matches(/^[\p{L}\p{M}][\p{L}\p{M}' .’-]*$/u, {
  message: 'Last name can only contain letters, spaces, hyphens, apostrophes and periods',
})
  lastName!: string;

  @ApiProperty({ format: 'password', minLength: 12, maxLength: 72 })
  @IsString()
  @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[^a-zA-Z0-9\s])[\s\S]{12,}$/,
    { message: 'Password must be at least 12 characters and include upper and lowercase letters, a number, and a symbol' })
  @Validate(BcryptLength)
  declare password: string;
}

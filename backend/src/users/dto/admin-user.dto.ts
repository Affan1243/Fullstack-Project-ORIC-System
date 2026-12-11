import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsEnum, ValidateIf } from 'class-validator';
import { Role } from '../entities/user.entity';

export class AdminUserDto {
  @ApiPropertyOptional({ enum: Role })
  @ValidateIf((_, value) => value !== undefined) @IsEnum(Role)
  role?: Role;

  @ApiPropertyOptional()
  @ValidateIf((_, value) => value !== undefined) @IsBoolean()
  isActive?: boolean;
}

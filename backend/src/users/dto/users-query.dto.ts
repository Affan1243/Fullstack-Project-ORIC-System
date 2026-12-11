import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEnum, IsIn, IsOptional, IsString, Matches, MaxLength } from 'class-validator';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { Role } from '../entities/user.entity';
import { trim } from './trim';

export class UsersQueryDto extends PaginationDto {
  @ApiPropertyOptional()
  @IsOptional() @Transform(trim) @IsString() @MaxLength(254) @Matches(/^[^\u0000]*$/)
  search?: string;

  @ApiPropertyOptional({ enum: Role })
  @IsOptional() @IsEnum(Role)
  role?: Role;

  @ApiPropertyOptional({ enum: ['active', 'inactive'] })
  @IsOptional() @IsIn(['active', 'inactive'])
  status?: 'active' | 'inactive';

  @ApiPropertyOptional({ enum: ['name', 'email', 'role', 'createdAt'], default: 'name' })
  @IsIn(['name', 'email', 'role', 'createdAt'])
  sortBy: 'name' | 'email' | 'role' | 'createdAt' = 'name';

  @ApiPropertyOptional({ enum: ['ASC', 'DESC'], default: 'ASC' })
  @IsIn(['ASC', 'DESC'])
  sortOrder: 'ASC' | 'DESC' = 'ASC';
}

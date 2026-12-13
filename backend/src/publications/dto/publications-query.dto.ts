import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsEnum, IsIn, IsInt, IsOptional, IsString, IsUUID, Matches, Max, MaxLength, Min } from 'class-validator';
import { Topic, topicNames } from '../../ai/ai.constants';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { PublicationType } from '../entities/publication.entity';
import { trim } from './trim';

export class PublicationsQueryDto extends PaginationDto {
  @ApiPropertyOptional({ maxLength: 180 })
  @IsOptional() @Transform(trim) @IsString() @MaxLength(180) @Matches(/^[^\u0000]*$/)
  search?: string;
  @ApiPropertyOptional({ minimum: 1000, maximum: 9999 })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1000) @Max(9999) year?: number;
  @ApiPropertyOptional({ enum: PublicationType }) @IsOptional() @IsEnum(PublicationType) type?: PublicationType;
  @ApiPropertyOptional({ format: 'uuid' }) @IsOptional() @IsUUID('4') projectId?: string;
  @ApiPropertyOptional({ enum: topicNames }) @IsOptional() @IsIn(topicNames) topic?: Topic;
  @ApiPropertyOptional({ enum: ['year', 'title', 'venue', 'citationCount'], default: 'year' })
  @IsIn(['year', 'title', 'venue', 'citationCount']) sortBy: 'year' | 'title' | 'venue' | 'citationCount' = 'year';
  @ApiPropertyOptional({ enum: ['ASC', 'DESC'], default: 'DESC' })
  @IsIn(['ASC', 'DESC']) sortOrder: 'ASC' | 'DESC' = 'DESC';
}

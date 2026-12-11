import { ApiProperty } from '@nestjs/swagger';
import { PublicationType } from '../../publications/entities/publication.entity';

export class ProfilePublicationDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() title!: string;
  @ApiProperty() venue!: string;
  @ApiProperty() year!: number;
  @ApiProperty({ enum: PublicationType }) type!: PublicationType;
  @ApiProperty() citationCount!: number;
}

import { ApiProperty } from '@nestjs/swagger';
import { Role } from '../entities/user.entity';

export class UserLookupEntryDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() name!: string;
  @ApiProperty({ enum: Role }) role!: Role;
  @ApiProperty({ type: String, nullable: true }) department!: string | null;
}

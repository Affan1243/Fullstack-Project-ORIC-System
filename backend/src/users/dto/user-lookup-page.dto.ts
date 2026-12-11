import { ApiProperty } from '@nestjs/swagger';
import { PaginationMetaDto } from '../../common/dto/pagination-meta.dto';
import { UserLookupEntryDto } from './user-lookup-entry.dto';

export class UserLookupPageDto {
  @ApiProperty({ type: [UserLookupEntryDto] }) data!: UserLookupEntryDto[];
  @ApiProperty({ type: PaginationMetaDto }) meta!: PaginationMetaDto;
}

import { ApiProperty } from '@nestjs/swagger';
import { PaginationMetaDto } from '../../common/dto/pagination-meta.dto';
import { ProfileViewDto } from './profile-view.dto';

export class UserPageDto {
  @ApiProperty({ type: [ProfileViewDto] }) data!: ProfileViewDto[];
  @ApiProperty({ type: PaginationMetaDto }) meta!: PaginationMetaDto;
}

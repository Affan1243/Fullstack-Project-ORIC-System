import { ApiProperty } from '@nestjs/swagger';
import { ProfileViewDto } from './profile-view.dto';
import { ProfilePublicationDto } from './profile-publication.dto';
import { ProfileStatsDto } from './profile-stats.dto';

export class ProfileDetailDto extends ProfileViewDto {
  @ApiProperty({ type: [ProfilePublicationDto] }) publications!: ProfilePublicationDto[];
  @ApiProperty({ type: ProfileStatsDto }) stats!: ProfileStatsDto;
}

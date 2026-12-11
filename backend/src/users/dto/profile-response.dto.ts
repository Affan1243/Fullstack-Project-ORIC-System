import { ApiProperty } from '@nestjs/swagger';
import { ProfileViewDto } from './profile-view.dto';

export class ProfileResponseDto {
  @ApiProperty({ type: ProfileViewDto }) data!: ProfileViewDto;
}

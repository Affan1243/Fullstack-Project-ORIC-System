import { ApiProperty } from '@nestjs/swagger';
import { ProfileDetailDto } from './profile-detail.dto';

export class ProfileDetailResponseDto {
  @ApiProperty({ type: ProfileDetailDto }) data!: ProfileDetailDto;
}

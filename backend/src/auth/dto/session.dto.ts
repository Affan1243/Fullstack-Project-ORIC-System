import { ApiProperty } from '@nestjs/swagger';
import { UserDto } from './user.dto';

export class SessionDto {
  @ApiProperty() accessToken!: string;
  @ApiProperty({ type: UserDto }) user!: UserDto;
}

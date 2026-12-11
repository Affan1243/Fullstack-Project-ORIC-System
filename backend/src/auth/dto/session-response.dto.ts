import { ApiProperty } from '@nestjs/swagger';
import { SessionDto } from './session.dto';

export class SessionResponseDto {
  @ApiProperty({ type: SessionDto }) data!: SessionDto;
}

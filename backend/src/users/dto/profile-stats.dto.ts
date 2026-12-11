import { ApiProperty } from '@nestjs/swagger';

export class ProfileStatsDto {
  @ApiProperty() publications!: number;
  @ApiProperty() totalCitations!: number;
  @ApiProperty() projects!: number;
}

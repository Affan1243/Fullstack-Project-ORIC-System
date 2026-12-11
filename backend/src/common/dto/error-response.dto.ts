import { ApiProperty } from '@nestjs/swagger';

export class ErrorResponseDto {
  @ApiProperty() statusCode!: number;
  @ApiProperty({ oneOf: [{ type: 'string' }, { type: 'array', items: { type: 'string' } }] })
  message!: string | string[];
  @ApiProperty() error!: string;
  @ApiProperty({ format: 'date-time' }) timestamp!: string;
  @ApiProperty() path!: string;
}

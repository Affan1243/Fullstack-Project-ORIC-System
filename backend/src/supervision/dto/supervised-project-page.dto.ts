import { ApiProperty } from '@nestjs/swagger';
import { PaginationMetaDto } from '../../common/dto/pagination-meta.dto';
import { SupervisedProjectDto } from './supervised-project.dto';

export class SupervisedProjectPageDto {
  @ApiProperty({ type: [SupervisedProjectDto] }) data!: SupervisedProjectDto[];
  @ApiProperty({ type: PaginationMetaDto }) meta!: PaginationMetaDto;
}

import { PartialType } from '@nestjs/swagger';
import { ProjectFieldsDto } from './project-fields.dto';

export class UpdateProjectDto extends PartialType(ProjectFieldsDto, { skipNullProperties: false }) {}

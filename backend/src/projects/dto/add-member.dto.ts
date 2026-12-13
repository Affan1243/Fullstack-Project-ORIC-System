import { ApiProperty } from '@nestjs/swagger';
import { IsUUID } from 'class-validator';
import { MemberRoleDto } from './member-role.dto';

export class AddMemberDto extends MemberRoleDto {
  @ApiProperty({ format: 'uuid' }) @IsUUID('4') userId!: string;
}

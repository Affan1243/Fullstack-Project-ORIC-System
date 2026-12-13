import { ApiProperty } from '@nestjs/swagger';
import { IsIn } from 'class-validator';
import { MemberRole } from '../entities/project-member.entity';

const memberRoles = [MemberRole.CO_INVESTIGATOR, MemberRole.ASSISTANT, MemberRole.MEMBER] as const;

export class MemberRoleDto {
  @ApiProperty({ enum: memberRoles }) @IsIn(memberRoles) role!: typeof memberRoles[number];
}

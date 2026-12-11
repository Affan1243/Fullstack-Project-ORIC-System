import { ApiProperty } from '@nestjs/swagger';
import { UserDto } from '../../auth/dto/user.dto';
import { User } from '../entities/user.entity';

export class ProfileViewDto extends UserDto {
  @ApiProperty({ type: String, nullable: true }) title!: string | null;
  @ApiProperty({ type: String, nullable: true }) department!: string | null;
  @ApiProperty({ type: String, nullable: true }) bio!: string | null;
  @ApiProperty({ type: String, nullable: true }) orcid!: string | null;
  @ApiProperty({ type: [String] }) researchInterests!: string[];

  static from(user: User): ProfileViewDto {
    const { title, department, bio, orcid, researchInterests } = user;
    return { ...UserDto.from(user), title, department, bio, orcid, researchInterests };
  }
}

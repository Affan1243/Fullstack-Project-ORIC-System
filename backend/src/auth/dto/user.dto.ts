import { ApiProperty } from '@nestjs/swagger';
import { Role, User } from '../../users/entities/user.entity';

export class UserDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() email!: string;
  @ApiProperty() firstName!: string;
  @ApiProperty() lastName!: string;
  @ApiProperty({ enum: Role }) role!: Role;
  @ApiProperty() isActive!: boolean;
  @ApiProperty({ type: String, format: 'date-time' }) createdAt!: Date;
  @ApiProperty({ type: String, format: 'date-time' }) updatedAt!: Date;

  static from(user: User): UserDto {
    const { id, email, firstName, lastName, role, isActive, createdAt, updatedAt } = user;
    return { id, email, firstName, lastName, role, isActive, createdAt, updatedAt };
  }
}

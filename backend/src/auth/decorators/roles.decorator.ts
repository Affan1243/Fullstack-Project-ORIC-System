import { SetMetadata } from '@nestjs/common';
import { Role } from '../../users/entities/user.entity';

export const ROLES = 'auth.roles';

export const Roles = (...roles: Role[]) => SetMetadata(ROLES, roles);

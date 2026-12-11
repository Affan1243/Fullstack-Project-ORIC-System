import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { pageResult } from '../common/pagination';
import { ProjectMember } from '../projects/entities/project-member.entity';
import { Publication } from '../publications/entities/publication.entity';
import { Role, User } from './entities/user.entity';
import { AdminUserDto } from './dto/admin-user.dto';
import { ProfileDto } from './dto/profile.dto';
import { ProfileViewDto } from './dto/profile-view.dto';
import { UserLookupDto } from './dto/user-lookup.dto';
import { UsersQueryDto } from './dto/users-query.dto';

@Injectable()
export class UsersService {
  constructor(@InjectRepository(User) private readonly users: Repository<User>) {}

  async profile(id: string) {
    const user = await this.users.findOneBy({ id });
    if (!user) throw new NotFoundException('User not found');
    const manager = this.users.manager;
    const [publications, projects] = await Promise.all([
      manager.createQueryBuilder(Publication, 'p').innerJoin('p.authors', 'author', 'author.id = :id', { id })
        .select(['p.id', 'p.title', 'p.venue', 'p.year', 'p.type', 'p.citationCount'])
        .orderBy('p.year', 'DESC').addOrderBy('p.title', 'ASC').addOrderBy('p.id', 'ASC').getMany(),
      manager.countBy(ProjectMember, { userId: id }),
    ]);
    return {
      ...ProfileViewDto.from(user), publications,
      stats: { publications: publications.length, totalCitations: publications.reduce((sum, row) => sum + row.citationCount, 0), projects },
    };
  }

  async list(filters: UsersQueryDto) {
    const { search, role, status, sortBy, sortOrder, page, limit } = filters;
    const query = this.users.createQueryBuilder('u');
    if (search) query.andWhere("strpos(lower(concat(u.firstName, ' ', u.lastName, ' ', u.email)), lower(:search)) > 0", { search });
    if (role) query.andWhere('u.role = :role', { role });
    if (status) query.andWhere('u.isActive = :active', { active: status === 'active' });
    if (sortBy === 'name') query.orderBy('u.firstName', sortOrder).addOrderBy('u.lastName', sortOrder);
    else query.orderBy(`u.${sortBy}`, sortOrder);
    const [users, total] = await query.addOrderBy('u.id', 'ASC').skip((page - 1) * limit).take(limit).getManyAndCount();
    return pageResult(users.map(ProfileViewDto.from), total, filters);
  }

  async lookup(query: UserLookupDto) {
    const { search, role, page, limit } = query;
    const rows = this.users.createQueryBuilder('u')
      .select(['u.id', 'u.firstName', 'u.lastName', 'u.role', 'u.department'])
      .where('u.isActive = true');
    if (role) rows.andWhere('u.role = :role', { role });
    if (search) rows.andWhere("strpos(lower(concat(u.firstName, ' ', u.lastName, ' ', u.department)), lower(:search)) > 0", { search });
    const [users, total] = await rows
      .orderBy('u.firstName', 'ASC').addOrderBy('u.lastName', 'ASC').addOrderBy('u.id', 'ASC')
      .skip((page - 1) * limit).take(limit).getManyAndCount();
    return pageResult(users.map(({ id, firstName, lastName, role, department }) =>
      ({ id, name: `${firstName} ${lastName}`, role, department })), total, query);
  }

  async updateProfile(manager: EntityManager, id: string, dto: ProfileDto) {
    const user = await this.lockUser(manager, id);
    const changes = Object.fromEntries(Object.entries(dto).filter(([, value]) => value !== undefined)
      .map(([key, value]) => [key, value === '' ? null : value]));
    if (!Object.keys(changes).length) throw new BadRequestException('Provide a profile field to update');
    return ProfileViewDto.from(await manager.save(User, Object.assign(user, changes)));
  }

  async updateUser(manager: EntityManager, actor: User, id: string, { role, isActive }: AdminUserDto) {
    if (role === undefined && isActive === undefined) throw new BadRequestException('Provide a role or account status');
    const user = await this.lockUser(manager, id);
    if (actor.id === user.id && (isActive === false || (role !== undefined && role !== Role.ADMIN))) {
      throw new ConflictException('You cannot deactivate or demote your own account');
    }
    if (role !== undefined) user.role = role;
    if (isActive !== undefined) user.isActive = isActive;
    return ProfileViewDto.from(await manager.save(User, user));
  }

  private async lockUser(manager: EntityManager, id: string) {
    const user = await manager.findOne(User, { where: { id }, lock: { mode: 'pessimistic_write' } });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }
}

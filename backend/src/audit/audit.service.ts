import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { AuditLog } from './entities/audit-log.entity';
import { AuditQueryDto } from './dto/audit-query.dto';

@Injectable()
export class AuditService {
  constructor(@InjectRepository(AuditLog) private readonly logs: Repository<AuditLog>) {}

  async record(manager: EntityManager, entry: Partial<AuditLog>) {
    await manager.save(AuditLog, entry);
  }

  async list({ page, limit, userId, action, from, to }: AuditQueryDto) {
    const start = from ? new Date(from) : undefined;
    const end = to ? new Date(to) : undefined;
    if ((start && !Number.isFinite(+start)) || (end && !Number.isFinite(+end))) {
      throw new BadRequestException('Date filters must be valid timestamps');
    }
    if (start && end && start > end) throw new BadRequestException('from must be before or equal to to');

    const query = this.logs.createQueryBuilder('log')
      .leftJoin('log.user', 'actor').addSelect(['actor.id', 'actor.firstName', 'actor.lastName']);
    if (userId) query.andWhere('log.userId = :userId', { userId });
    if (action) query.andWhere('log.action = :action', { action });
    if (start) query.andWhere('log.createdAt >= :start', { start });
    if (end) query.andWhere('log.createdAt <= :end', { end });

    const [data, total] = await query.orderBy('log.createdAt', 'DESC').addOrderBy('log.id', 'DESC')
      .skip((page - 1) * limit).take(limit).getManyAndCount();
    return { data, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
  }
}

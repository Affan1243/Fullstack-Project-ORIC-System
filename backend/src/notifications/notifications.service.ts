import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { PaginationDto } from '../common/dto/pagination.dto';
import { pageResult } from '../common/pagination';
import { Notification } from './entities/notification.entity';

type NewNotification = Pick<Notification, 'userId' | 'type' | 'title' | 'message' | 'link'>;

@Injectable()
export class NotificationsService {
  constructor(@InjectRepository(Notification) private readonly notifications: Repository<Notification>) {}

  async create(input: NewNotification | NewNotification[], manager = this.notifications.manager) {
    if (!Array.isArray(input) || input.length) await manager.insert(Notification, input);
  }

  async list(userId: string, query: PaginationDto) {
    const { page, limit } = query;
    const [data, total] = await this.notifications.findAndCount({
      where: { userId }, order: { createdAt: 'DESC', id: 'DESC' }, skip: (page - 1) * limit, take: limit,
    });
    return pageResult(data, total, query);
  }

  count(userId: string) {
    return this.notifications.countBy({ userId, readAt: IsNull() });
  }

  async markRead(userId: string, id?: string) {
    const owner = id ? { id, userId } : { userId };
    const { affected } = await this.notifications.update({ ...owner, readAt: IsNull() }, { readAt: new Date() });
    if (id && !affected && !(await this.notifications.existsBy(owner))) throw new NotFoundException('Notification not found');
    return { updated: affected ?? 0 };
  }
}

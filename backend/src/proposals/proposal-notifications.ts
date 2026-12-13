import { EntityManager } from 'typeorm';
import { NotificationType } from '../notifications/entities/notification.entity';
import { NotificationsService } from '../notifications/notifications.service';
import { Role, User } from '../users/entities/user.entity';
import { Proposal } from './entities/proposal.entity';

export async function notifyProposalAdmins(
  notifications: NotificationsService, manager: EntityManager, proposal: Proposal, type: NotificationType, title: string,
) {
  const admins = await manager.findBy(User, { role: Role.ADMIN, isActive: true });
  await notifications.create(admins.map(({ id }) => ({
    userId: id, type, title, message: proposal.title, link: `/proposals/${proposal.id}`,
  })), manager);
}

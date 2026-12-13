import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { User } from '../../users/entities/user.entity';

export enum NotificationType {
  PROPOSAL_SUBMITTED = 'PROPOSAL_SUBMITTED',
  PROPOSAL_ENDORSED = 'PROPOSAL_ENDORSED',
  PROPOSAL_RETURNED = 'PROPOSAL_RETURNED',
  REVIEW_ASSIGNED = 'REVIEW_ASSIGNED',
  REVIEW_SUBMITTED = 'REVIEW_SUBMITTED',
  PROPOSAL_DECIDED = 'PROPOSAL_DECIDED',
  PROJECT_MEMBER_ADDED = 'PROJECT_MEMBER_ADDED',
  TASK_ASSIGNED = 'TASK_ASSIGNED',
}

@Entity('notifications')
@Index('IDX_notifications_user_date', ['userId', 'createdAt'])
@Index('IDX_notifications_unread', ['userId'], { where: '"readAt" IS NULL' })
export class Notification {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column('uuid') userId!: string;
  @ManyToOne(() => User, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId', foreignKeyConstraintName: 'FK_notifications_user' })
  user!: User;
  @Column({ length: 60 }) type!: NotificationType;
  @Column({ length: 180 }) title!: string;
  @Column('text') message!: string;
  @Column({ length: 300 }) link!: string;
  @Column({ type: 'timestamptz', nullable: true }) readAt!: Date | null;
  @CreateDateColumn({ type: 'timestamptz' }) createdAt!: Date;
}

import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { AuditAction } from '../audit-actions';

export { AuditAction } from '../audit-actions';

@Entity('audit_logs')
@Index('IDX_audit_logs_user_date', ['userId', 'createdAt'])
@Index('IDX_audit_logs_action_date', ['action', 'createdAt'])
export class AuditLog {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid', nullable: true })
  userId!: string | null;

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'userId', foreignKeyConstraintName: 'FK_audit_logs_user' })
  user!: User | null;

  @Column({ length: 60 })
  action!: AuditAction;

  @Column({ length: 60 })
  entityType!: string;

  @Column({ type: 'uuid', nullable: true })
  entityId!: string | null;

  @Column({ type: 'jsonb', default: {} })
  metadata!: Record<string, unknown>;

  @Column({ type: 'inet', nullable: true })
  ip!: string | null;

  @Index('IDX_audit_logs_date')
  @CreateDateColumn({ type: 'timestamptz' })
  createdAt!: Date;
}

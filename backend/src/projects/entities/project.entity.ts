import { Check, Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, OneToOne, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { Proposal } from '../../proposals/entities/proposal.entity';
import { User } from '../../users/entities/user.entity';

export enum ProjectStatus {
  PLANNING = 'PLANNING',
  ACTIVE = 'ACTIVE',
  ON_HOLD = 'ON_HOLD',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
}

@Entity('projects')
@Check('CHK_projects_dates', '"endDate" >= "startDate"')
@Index('IDX_projects_status_updated', ['status', 'updatedAt'])
@Index('IDX_projects_supervisor', ['supervisorId'])
export class Project {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column({ length: 180 }) title!: string;
  @Column('text') summary!: string;
  @Column({ type: 'enum', enum: ProjectStatus, enumName: 'project_status', default: ProjectStatus.PLANNING })
  status!: ProjectStatus;
  @Column('date') startDate!: string;
  @Column('date') endDate!: string;
  @Column({ type: 'uuid', nullable: true }) proposalId!: string | null;
  @OneToOne(() => Proposal, { nullable: true })
  @JoinColumn({ name: 'proposalId', foreignKeyConstraintName: 'FK_projects_proposal' })
  proposal!: Proposal | null;
  @Column('uuid') leadId!: string;
  @ManyToOne(() => User, { nullable: false })
  @JoinColumn({ name: 'leadId', foreignKeyConstraintName: 'FK_projects_lead' })
  lead!: User;
  @Column({ type: 'uuid', nullable: true }) supervisorId!: string | null;
  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'supervisorId', foreignKeyConstraintName: 'FK_projects_supervisor' })
  supervisor!: User | null;
  @CreateDateColumn({ type: 'timestamptz' }) createdAt!: Date;
  @UpdateDateColumn({ type: 'timestamptz' }) updatedAt!: Date;
}

import { Check, Column, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Project } from './project.entity';
import { money } from './funding-columns';

export enum GrantStatus {
  PENDING = 'PENDING',
  AWARDED = 'AWARDED',
  CLOSED = 'CLOSED',
}

@Entity('grants')
@Check('CHK_grants_amount', 'amount > 0')
@Index('IDX_grants_project_awarded', ['projectId', 'awardedDate'])
export class Grant {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column('uuid') projectId!: string;
  @ManyToOne(() => Project, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'projectId', foreignKeyConstraintName: 'FK_grants_project' })
  project!: Project;
  @Column({ length: 160 }) funderName!: string;
  @Column(money) amount!: number;
  @Column({ length: 3, default: 'USD' }) currency!: string;
  @Column('date') awardedDate!: string;
  @Column({ type: 'enum', enum: GrantStatus, enumName: 'grant_status' }) status!: GrantStatus;
}

import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { Project } from './project.entity';
import { Milestone } from './milestone.entity';

export enum TaskPriority {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
}

export enum TaskStatus {
  TODO = 'TODO',
  IN_PROGRESS = 'IN_PROGRESS',
  IN_REVIEW = 'IN_REVIEW',
  DONE = 'DONE',
}

@Entity('tasks')
@Index('IDX_tasks_project_due', ['projectId', 'dueDate'])
@Index('IDX_tasks_project_assignee', ['projectId', 'assigneeId'])
@Index('IDX_tasks_milestone', ['milestoneId'])
export class Task {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column('uuid') projectId!: string;
  @ManyToOne(() => Project, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'projectId', foreignKeyConstraintName: 'FK_tasks_project' })
  project!: Project;
  @Column({ type: 'uuid', nullable: true }) milestoneId!: string | null;
  @ManyToOne(() => Milestone, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'milestoneId', foreignKeyConstraintName: 'FK_tasks_milestone' })
  milestone!: Milestone | null;
  @Column({ length: 180 }) title!: string;
  @Column('text') description!: string;
  @Column({ type: 'uuid', nullable: true }) assigneeId!: string | null;
  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'assigneeId', foreignKeyConstraintName: 'FK_tasks_assignee' })
  assignee!: User | null;
  @Column({ type: 'enum', enum: TaskPriority, enumName: 'task_priority', default: TaskPriority.MEDIUM })
  priority!: TaskPriority;
  @Column({ type: 'enum', enum: TaskStatus, enumName: 'task_status', default: TaskStatus.TODO })
  status!: TaskStatus;
  @Column('date') dueDate!: string;
  @CreateDateColumn({ type: 'timestamptz' }) createdAt!: Date;
}

import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { Project } from './project.entity';

export enum MemberRole {
  LEAD = 'LEAD',
  CO_INVESTIGATOR = 'CO_INVESTIGATOR',
  ASSISTANT = 'ASSISTANT',
  MEMBER = 'MEMBER',
}

@Entity('project_members')
@Index('IDX_project_members_user', ['userId'])
@Index('UQ_project_members_lead', ['projectId'], { unique: true, where: "role = 'LEAD'" })
export class ProjectMember {
  @PrimaryColumn('uuid') projectId!: string;
  @PrimaryColumn('uuid') userId!: string;
  @ManyToOne(() => Project, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'projectId', foreignKeyConstraintName: 'FK_project_members_project' })
  project!: Project;
  @ManyToOne(() => User, { nullable: false })
  @JoinColumn({ name: 'userId', foreignKeyConstraintName: 'FK_project_members_user' })
  user!: User;
  @Column({ type: 'enum', enum: MemberRole, enumName: 'project_member_role' }) role!: MemberRole;
  @CreateDateColumn({ type: 'timestamptz' }) joinedAt!: Date;
}

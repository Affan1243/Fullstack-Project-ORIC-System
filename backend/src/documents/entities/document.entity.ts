import { Check, Column, DeleteDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Project } from '../../projects/entities/project.entity';
import { User } from '../../users/entities/user.entity';

@Entity('documents')
@Check('CHK_documents_version', '"currentVersion" >= 1')
@Index('IDX_documents_project_title', ['projectId', 'title'])
export class Document {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column('uuid') projectId!: string;
  @ManyToOne(() => Project, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'projectId', foreignKeyConstraintName: 'FK_documents_project' })
  project!: Project;
  @Column({ length: 180 }) title!: string;
  @Column({ length: 80 }) category!: string;
  @Column({ type: 'integer', default: 1 }) currentVersion!: number;
  @Column('uuid') createdById!: string;
  @ManyToOne(() => User, { nullable: false })
  @JoinColumn({ name: 'createdById', foreignKeyConstraintName: 'FK_documents_creator' })
  createdBy!: User;
  @DeleteDateColumn({ type: 'timestamptz' }) deletedAt!: Date | null;
}

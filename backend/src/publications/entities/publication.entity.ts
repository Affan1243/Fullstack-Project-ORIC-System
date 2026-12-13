import { Check, Column, Entity, Index, JoinColumn, JoinTable, ManyToMany, ManyToOne, PrimaryGeneratedColumn, Unique } from 'typeorm';
import { Project } from '../../projects/entities/project.entity';
import { User } from '../../users/entities/user.entity';

export enum PublicationType {
  JOURNAL = 'JOURNAL',
  CONFERENCE = 'CONFERENCE',
  PREPRINT = 'PREPRINT',
}

export enum PublicationStatus {
  SUBMITTED = 'SUBMITTED',
  ACCEPTED = 'ACCEPTED',
  PUBLISHED = 'PUBLISHED',
}

@Entity('publications')
@Unique('UQ_publications_doi', ['doi'])
@Check('CHK_publications_doi_normalized', 'doi = lower(btrim(doi))')
@Check('CHK_publications_year', 'year BETWEEN 1000 AND 9999')
@Check('CHK_publications_citations', '"citationCount" >= 0')
@Index('IDX_publications_year', ['year'])
@Index('IDX_publications_project', ['projectId'])
@Index('IDX_publications_topic', ['topic'])
export class Publication {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column({ length: 180 }) title!: string;
  @Column('text') abstract!: string;
  @Column({ type: 'enum', enum: PublicationType, enumName: 'publication_type' }) type!: PublicationType;
  @Column({ length: 180 }) venue!: string;
  @Column('smallint') year!: number;
  @Column({ type: 'varchar', length: 255, nullable: true }) doi!: string | null;
  @Column({ type: 'enum', enum: PublicationStatus, enumName: 'publication_status' }) status!: PublicationStatus;
  @Column({ type: 'integer', default: 0 }) citationCount!: number;
  @Column({ type: 'uuid', nullable: true }) projectId!: string | null;
  @ManyToOne(() => Project, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'projectId', foreignKeyConstraintName: 'FK_publications_project' })
  project!: Project | null;
  @Column({ type: 'varchar', length: 100, nullable: true }) topic!: string | null;
  @Column({ type: 'text', array: true, default: () => "'{}'" }) coAuthors!: string[];
  @Column('uuid') createdById!: string;
  @ManyToOne(() => User, { nullable: false })
  @JoinColumn({ name: 'createdById', foreignKeyConstraintName: 'FK_publications_creator' })
  createdBy!: User;
  @ManyToMany(() => User)
  @JoinTable({
    name: 'publication_authors',
    joinColumn: { name: 'publicationId', referencedColumnName: 'id', foreignKeyConstraintName: 'FK_publication_authors_publication' },
    inverseJoinColumn: { name: 'userId', referencedColumnName: 'id', foreignKeyConstraintName: 'FK_publication_authors_user' },
  })
  authors!: User[];
}

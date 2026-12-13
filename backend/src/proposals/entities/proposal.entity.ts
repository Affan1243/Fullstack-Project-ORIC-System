import { Check, Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, OneToMany, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { Review } from './review.entity';

export enum ProposalStatus {
  DRAFT = 'DRAFT',
  SUBMITTED = 'SUBMITTED',
  UNDER_REVIEW = 'UNDER_REVIEW',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  REVISION_REQUESTED = 'REVISION_REQUESTED',
}

@Entity('proposals')
@Check('CHK_proposals_budget', '"requestedBudget" > 0')
@Check('CHK_proposals_duration', '"durationMonths" BETWEEN 1 AND 60')
@Check('CHK_proposals_content', `status IN ('DRAFT', 'REVISION_REQUESTED') OR
  (abstract IS NOT NULL AND objectives IS NOT NULL AND methodology IS NOT NULL) OR "pdfStoredName" IS NOT NULL`)
@Index('IDX_proposals_owner', ['submittedById', 'createdAt'])
@Index('IDX_proposals_status', ['status', 'createdAt'])
@Index('IDX_proposals_supervisor_status', ['supervisorId', 'status'])
export class Proposal {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column({ length: 180 }) title!: string;
  @Column({ type: 'text', nullable: true }) abstract!: string | null;
  @Column({ type: 'text', nullable: true }) objectives!: string | null;
  @Column({ type: 'text', nullable: true }) methodology!: string | null;
  @Column({ type: 'varchar', length: 255, nullable: true }) pdfOriginalName!: string | null;
  @Column({ type: 'varchar', length: 100, nullable: true }) pdfStoredName!: string | null;
  @Column({ type: 'integer', nullable: true }) pdfSize!: number | null;
  @Column({ type: 'text', array: true, default: () => "'{}'" }) keywords!: string[];
  @Column({ type: 'numeric', precision: 12, scale: 2, transformer: { to: (value: number) => value, from: Number } })
  requestedBudget!: number;
  @Column('smallint') durationMonths!: number;
  @Column({ length: 120 }) department!: string;
  @Column({ type: 'varchar', length: 100, nullable: true }) topic!: string | null;
  @Column({ type: 'enum', enum: ProposalStatus, enumName: 'proposal_status', default: ProposalStatus.DRAFT })
  status!: ProposalStatus;
  @Column({ type: 'text', nullable: true }) decisionNote!: string | null;
  @Column('uuid') submittedById!: string;
  @ManyToOne(() => User, { nullable: false })
  @JoinColumn({ name: 'submittedById', foreignKeyConstraintName: 'FK_proposals_owner' })
  submittedBy!: User;
  @Column({ type: 'uuid', nullable: true }) supervisorId!: string | null;
  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'supervisorId', foreignKeyConstraintName: 'FK_proposals_supervisor' })
  supervisor!: User | null;
  @Column({ type: 'timestamptz', nullable: true }) endorsedAt!: Date | null;
  @Column({ type: 'text', nullable: true }) endorsementNote!: string | null;
  @OneToMany(() => Review, (review) => review.proposal) reviews!: Review[];
  @CreateDateColumn({ type: 'timestamptz' }) createdAt!: Date;
  @UpdateDateColumn({ type: 'timestamptz' }) updatedAt!: Date;
  @Column({ type: 'timestamptz', nullable: true }) submittedAt!: Date | null;
  @Column({ type: 'timestamptz', nullable: true }) decidedAt!: Date | null;

  toJSON() {
    const { pdfStoredName, pdfOriginalName, pdfSize, ...proposal } = this;
    return { ...proposal, hasPdf: !!pdfStoredName, pdfName: pdfOriginalName ?? null, pdfSize: pdfSize ?? null };
  }
}

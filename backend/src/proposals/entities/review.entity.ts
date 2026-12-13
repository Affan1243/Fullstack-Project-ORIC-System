import { Check, Column, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, Unique } from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { Proposal } from './proposal.entity';

export enum Recommendation {
  APPROVE = 'APPROVE',
  REJECT = 'REJECT',
  REVISE = 'REVISE',
}

@Entity('reviews')
@Unique('UQ_reviews_proposal_reviewer', ['proposalId', 'reviewerId'])
@Check('CHK_reviews_originality', 'originality BETWEEN 1 AND 5')
@Check('CHK_reviews_feasibility', 'feasibility BETWEEN 1 AND 5')
@Check('CHK_reviews_impact', 'impact BETWEEN 1 AND 5')
@Check('CHK_reviews_budget', 'budget BETWEEN 1 AND 5')
@Index('IDX_reviews_reviewer', ['reviewerId', 'dueDate'])
export class Review {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column('uuid') proposalId!: string;
  @ManyToOne(() => Proposal, (proposal) => proposal.reviews, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'proposalId', foreignKeyConstraintName: 'FK_reviews_proposal' })
  proposal!: Proposal;
  @Column('uuid') reviewerId!: string;
  @ManyToOne(() => User, { nullable: false })
  @JoinColumn({ name: 'reviewerId', foreignKeyConstraintName: 'FK_reviews_reviewer' })
  reviewer!: User;
  @Column('uuid') assignedById!: string;
  @ManyToOne(() => User, { nullable: false })
  @JoinColumn({ name: 'assignedById', foreignKeyConstraintName: 'FK_reviews_assigner' })
  assignedBy!: User;
  @Column('date') dueDate!: string;
  @Column({ type: 'smallint', nullable: true }) originality!: number | null;
  @Column({ type: 'smallint', nullable: true }) feasibility!: number | null;
  @Column({ type: 'smallint', nullable: true }) impact!: number | null;
  @Column({ type: 'smallint', nullable: true }) budget!: number | null;
  @Column({ type: 'text', nullable: true }) comments!: string | null;
  @Column({ type: 'enum', enum: Recommendation, enumName: 'review_recommendation', nullable: true })
  recommendation!: Recommendation | null;
  @Column({ type: 'timestamptz', nullable: true }) submittedAt!: Date | null;
}

import { Check, Column, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { Grant } from './grant.entity';
import { money } from './funding-columns';

@Entity('expenses')
@Check('CHK_expenses_amount', 'amount > 0')
@Index('IDX_expenses_grant_date', ['grantId', 'spentOn'])
export class Expense {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column('uuid') grantId!: string;
  @ManyToOne(() => Grant, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'grantId', foreignKeyConstraintName: 'FK_expenses_grant' })
  grant!: Grant;
  @Column(money) amount!: number;
  @Column({ length: 80 }) category!: string;
  @Column('text') description!: string;
  @Column('date') spentOn!: string;
  @Column('uuid') recordedById!: string;
  @ManyToOne(() => User, { nullable: false })
  @JoinColumn({ name: 'recordedById', foreignKeyConstraintName: 'FK_expenses_recorder' })
  recordedBy!: User;
}

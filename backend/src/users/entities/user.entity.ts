import { Check, Column, CreateDateColumn, Entity, PrimaryGeneratedColumn, Unique, UpdateDateColumn } from 'typeorm';

export enum Role {
  ADMIN = 'ADMIN',
  SUPERVISOR = 'SUPERVISOR',
  RESEARCHER = 'RESEARCHER',
  REVIEWER = 'REVIEWER',
}

@Entity('users')
@Unique('UQ_users_email', ['email'])
@Check('CHK_users_email_normalized', 'email = lower(btrim(email))')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ length: 254 })
  email!: string;

  @Column({ length: 60, select: false })
  passwordHash!: string;

  @Column({ length: 60 })
  firstName!: string;

  @Column({ length: 60 })
  lastName!: string;

  @Column({ type: 'enum', enum: Role, enumName: 'user_role', default: Role.RESEARCHER })
  role!: Role;

  @Column({ default: true })
  isActive!: boolean;

  @Column({ type: 'varchar', length: 100, nullable: true })
  title!: string | null;

  @Column({ type: 'varchar', length: 120, nullable: true })
  department!: string | null;

  @Column({ type: 'text', nullable: true })
  bio!: string | null;

  @Column({ type: 'varchar', length: 19, nullable: true })
  orcid!: string | null;

  @Column({ type: 'text', array: true, default: () => "'{}'" })
  researchInterests!: string[];

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt!: Date;
}

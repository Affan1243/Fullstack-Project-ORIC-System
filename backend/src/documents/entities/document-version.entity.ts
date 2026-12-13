import { Check, Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn, Unique } from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { Document } from './document.entity';

@Entity('document_versions')
@Unique('UQ_document_versions_number', ['documentId', 'versionNumber'])
@Unique('UQ_document_versions_stored_name', ['storedName'])
@Check('CHK_document_versions_number', '"versionNumber" >= 1')
@Check('CHK_document_versions_size', '"fileSize" BETWEEN 1 AND 10485760')
export class DocumentVersion {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column('uuid') documentId!: string;
  @ManyToOne(() => Document, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'documentId', foreignKeyConstraintName: 'FK_document_versions_document' })
  document!: Document;
  @Column('integer') versionNumber!: number;
  @Column({ length: 255 }) originalName!: string;
  @Column({ length: 36 }) storedName!: string;
  @Column('integer') fileSize!: number;
  @Column({ length: 150 }) mimeType!: string;
  @Column({ type: 'text', nullable: true }) changeNote!: string | null;
  @Column('uuid') uploadedById!: string;
  @ManyToOne(() => User, { nullable: false })
  @JoinColumn({ name: 'uploadedById', foreignKeyConstraintName: 'FK_document_versions_uploader' })
  uploadedBy!: User;
  @CreateDateColumn({ type: 'timestamptz' }) createdAt!: Date;
}

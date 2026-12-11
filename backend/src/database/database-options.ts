import { DataSourceOptions } from 'typeorm';
import { AuditLog } from '../audit/entities/audit-log.entity';
import { RefreshToken } from '../auth/entities/refresh-token.entity';
import { Document } from '../documents/entities/document.entity';
import { DocumentVersion } from '../documents/entities/document-version.entity';
import { Notification } from '../notifications/entities/notification.entity';
import { Publication } from '../publications/entities/publication.entity';
import { Proposal } from '../proposals/entities/proposal.entity';
import { Review } from '../proposals/entities/review.entity';
import { Expense } from '../projects/entities/expense.entity';
import { Grant } from '../projects/entities/grant.entity';
import { Project } from '../projects/entities/project.entity';
import { ProjectMember } from '../projects/entities/project-member.entity';
import { Milestone } from '../projects/entities/milestone.entity';
import { Task } from '../projects/entities/task.entity';
import { User } from '../users/entities/user.entity';
import { Foundation1780000000000 } from './migrations/1780000000000-Foundation';
import { ProposalWorkflow1795690000000 } from './migrations/1795690000000-ProposalWorkflow';
import { ProjectDelivery1795700000000 } from './migrations/1795700000000-ProjectDelivery';
import { ResearchOutputs1795710000000 } from './migrations/1795710000000-ResearchOutputs';
import { Supervision1795800000000 } from './migrations/1795800000000-Supervision';
import { ProposalPdf1795810000000 } from './migrations/1795810000000-ProposalPdf';

export function databaseOptions(url: string): DataSourceOptions {
  return {
    type: 'postgres',
    url,
    entities: [User, RefreshToken, AuditLog, Proposal, Review, Notification, Project, ProjectMember, Grant, Expense, Milestone, Task,
      Document, DocumentVersion, Publication],
    migrations: [Foundation1780000000000, ProposalWorkflow1795690000000, ProjectDelivery1795700000000,
      ResearchOutputs1795710000000, Supervision1795800000000, ProposalPdf1795810000000],
    synchronize: false,
    installExtensions: false,
    uuidExtension: 'pgcrypto',
  };
}

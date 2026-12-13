import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AiModule } from '../ai/ai.module';
import { AuditModule } from '../audit/audit.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { Proposal } from './entities/proposal.entity';
import { ProposalsService } from './proposals.service';
import { Review } from './entities/review.entity';
import { ProposalsController } from './proposals.controller';
import { ProposalEndorsementController } from './proposal-endorsement.controller';
import { ProposalEndorsementService } from './proposal-endorsement.service';
import { ProposalPdfController } from './proposal-pdf.controller';
import { ProposalPdfService } from './proposal-pdf.service';
import { ProposalQueryService } from './proposal-query.service';

@Module({
  imports: [TypeOrmModule.forFeature([Proposal, Review]), NotificationsModule, AuditModule, AiModule],
  controllers: [ProposalsController, ProposalEndorsementController, ProposalPdfController],
  providers: [ProposalsService, ProposalEndorsementService, ProposalPdfService, ProposalQueryService],
})
export class ProposalsModule {}

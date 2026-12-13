import { Injectable, NotFoundException } from '@nestjs/common';
import { rm } from 'node:fs/promises';
import { join } from 'node:path';
import { AuthRequest } from '../auth/auth-request';
import { DiskUpload, uploadDirectory, verifyUpload } from '../documents/document-files';
import { User } from '../users/entities/user.entity';
import { Proposal } from './entities/proposal.entity';
import { lockEditableProposal, proposalEditDate } from './proposal-state';

export const proposalPdfDirectory = join(uploadDirectory, 'proposals');

@Injectable()
export class ProposalPdfService {
  async upload(req: AuthRequest, user: User, id: string, file?: DiskUpload) {
    const manager = req.auditManager!;
    const proposal = await lockEditableProposal(manager, user, id);
    const { originalName, storedName, fileSize } = await verifyUpload(file);
    this.removeAfterCommit(req, proposal.pdfStoredName);
    return manager.save(Proposal, Object.assign(proposal, {
      pdfOriginalName: originalName, pdfStoredName: storedName, pdfSize: fileSize, updatedAt: proposalEditDate(proposal),
    }));
  }

  async remove(req: AuthRequest, user: User, id: string) {
    const manager = req.auditManager!;
    const proposal = await lockEditableProposal(manager, user, id);
    if (!proposal.pdfStoredName) throw new NotFoundException('Proposal PDF not found');
    this.removeAfterCommit(req, proposal.pdfStoredName);
    await manager.save(Proposal, Object.assign(proposal, {
      pdfOriginalName: null, pdfStoredName: null, pdfSize: null, updatedAt: proposalEditDate(proposal),
    }));
  }

  private removeAfterCommit(req: AuthRequest, filename: string | null) {
    if (filename) req.afterAuditCommit = () => rm(join(proposalPdfDirectory, filename), { force: true });
  }
}

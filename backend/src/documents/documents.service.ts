import { Injectable, NotFoundException } from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';
import { PaginationDto } from '../common/dto/pagination.dto';
import { pageResult } from '../common/pagination';
import { ProjectsService } from '../projects/projects.service';
import { User } from '../users/entities/user.entity';
import { Document } from './entities/document.entity';
import { DocumentVersion } from './entities/document-version.entity';
import { DiskUpload, verifyUpload } from './document-files';

function versionView({ storedName: _, ...version }: DocumentVersion) {
  return version;
}

@Injectable()
export class DocumentsService {
  constructor(private readonly db: DataSource, private readonly projects: ProjectsService) {}

  async list(user: User, projectId: string, query: PaginationDto) {
    await this.projects.access(user, projectId);
    const [data, total] = await this.db.manager.findAndCount(Document, {
      where: { projectId }, order: { title: 'ASC', id: 'ASC' }, skip: (query.page - 1) * query.limit, take: query.limit,
    });
    return pageResult(data, total, query);
  }

  async create(manager: EntityManager, user: User, projectId: string,
    { title, category, changeNote }: { title: string; category: string; changeNote?: string }, file?: DiskUpload) {
    const project = await this.projects.access(user, projectId, 'contribute', manager, true);
    const metadata = await verifyUpload(file);
    const document = await manager.save(Document, manager.create(Document, {
      projectId: project.id, title, category, createdById: user.id,
    }));
    await manager.insert(DocumentVersion, {
      ...metadata, documentId: document.id, versionNumber: 1, changeNote: changeNote || null, uploadedById: user.id,
    });
    return document;
  }

  async addVersion(manager: EntityManager, user: User, projectId: string, id: string, changeNote?: string, file?: DiskUpload) {
    await this.projects.access(user, projectId, 'contribute', manager, true);
    const document = await this.find(manager, projectId, id, true);
    const metadata = await verifyUpload(file);
    const version = await manager.save(DocumentVersion, manager.create(DocumentVersion, {
      ...metadata, documentId: document.id, versionNumber: document.currentVersion + 1,
      changeNote: changeNote || null, uploadedById: user.id,
    }));
    document.currentVersion = version.versionNumber;
    await manager.save(Document, document);
    return versionView(version);
  }

  async versions(user: User, projectId: string, id: string, query: PaginationDto) {
    await this.projects.access(user, projectId);
    await this.find(this.db.manager, projectId, id);
    const [data, total] = await this.db.manager.findAndCount(DocumentVersion, {
      where: { documentId: id }, order: { versionNumber: 'DESC' }, skip: (query.page - 1) * query.limit, take: query.limit,
    });
    return pageResult(data.map(versionView), total, query);
  }

  async download(user: User, projectId: string, id: string, versionNumber: number) {
    await this.projects.access(user, projectId);
    await this.find(this.db.manager, projectId, id);
    const version = await this.db.manager.findOneBy(DocumentVersion, { documentId: id, versionNumber });
    if (!version) throw new NotFoundException('Document version not found');
    return version;
  }

  async remove(manager: EntityManager, user: User, projectId: string, id: string) {
    await this.projects.access(user, projectId, 'manage', manager, true);
    const document = await this.find(manager, projectId, id, true);
    await manager.softRemove(Document, document);
  }

  private async find(manager: EntityManager, projectId: string, id: string, lock = false) {
    const document = await manager.findOne(Document, {
      where: { id, projectId }, ...(lock ? { lock: { mode: 'pessimistic_write' as const } } : {}),
    });
    if (!document) throw new NotFoundException('Document not found');
    return document;
  }
}

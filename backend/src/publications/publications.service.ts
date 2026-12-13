import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource, EntityManager, In, QueryFailedError } from 'typeorm';
import { AiService } from '../ai/ai.service';
import { pageResult } from '../common/pagination';
import { ProjectsService } from '../projects/projects.service';
import { Role, User } from '../users/entities/user.entity';
import { Publication } from './entities/publication.entity';
import { CreatePublicationDto } from './dto/create-publication.dto';
import { PublicationsQueryDto } from './dto/publications-query.dto';
import { UpdatePublicationDto } from './dto/update-publication.dto';

@Injectable()
export class PublicationsService {
  constructor(private readonly db: DataSource, private readonly projects: ProjectsService, private readonly ai: AiService) {}

  async list(query: PublicationsQueryDto) {
    const { search, year, type, projectId, topic, sortBy, sortOrder, page, limit } = query;
    const rows = this.readQuery(this.db.manager);
    if (search) rows.andWhere(`(
      strpos(lower(concat(p.title, ' ', p.venue, ' ', array_to_string(p.coAuthors, ' '))), lower(:search)) > 0
      OR EXISTS (SELECT 1 FROM publication_authors pa
        JOIN users u ON u.id = pa."userId" WHERE pa."publicationId" = p.id
        AND strpos(lower(concat(u."firstName", ' ', u."lastName")), lower(:search)) > 0)
    )`, { search });
    if (year) rows.andWhere('p.year = :year', { year });
    if (type) rows.andWhere('p.type = :type', { type });
    if (projectId) rows.andWhere('p.projectId = :projectId', { projectId });
    if (topic) rows.andWhere('p.topic = :topic', { topic });
    const [data, total] = await rows.orderBy(`p.${sortBy}`, sortOrder).addOrderBy('p.id', 'ASC')
      .skip((page - 1) * limit).take(limit).getManyAndCount();
    return pageResult(data, total, query);
  }

  async detail(id: string, manager = this.db.manager) {
    const publication = await this.readQuery(manager).where('p.id = :id', { id }).getOne();
    if (!publication) throw new NotFoundException('Publication not found');
    return publication;
  }

  async create(manager: EntityManager, user: User, { authorIds, ...fields }: CreatePublicationDto) {
    if (fields.projectId) await this.projects.access(user, fields.projectId, 'contribute', manager);
    const authors = await this.resolveAuthors(manager, authorIds ?? [user.id]);
    this.assertAuthors(authors, fields.coAuthors);
    const topic = fields.topic ?? await this.ai.topTopic({ title: fields.title, abstract: fields.abstract });
    return this.save(manager, manager.create(Publication, { ...fields, topic, authors, createdById: user.id }));
  }

  async update(manager: EntityManager, user: User, id: string, { authorIds, ...fields }: UpdatePublicationDto) {
    const publication = await this.manage(manager, user, id);
    const changes = Object.fromEntries(Object.entries(fields).filter(([, value]) => value !== undefined));
    if (authorIds === undefined && !Object.keys(changes).length) throw new BadRequestException('Provide a field to update');
    if (fields.projectId && fields.projectId.toLowerCase() !== publication.projectId) {
      await this.projects.access(user, fields.projectId, 'contribute', manager);
    }
    const authors = authorIds === undefined
      ? await manager.createQueryBuilder().relation(Publication, 'authors').of(id).loadMany<User>()
      : await this.resolveAuthors(manager, authorIds);
    this.assertAuthors(authors, fields.coAuthors ?? publication.coAuthors);
    return this.save(manager, Object.assign(publication, changes, { authors }));
  }

  async remove(manager: EntityManager, user: User, id: string) {
    await this.manage(manager, user, id);
    await manager.delete(Publication, id);
  }

  private async resolveAuthors(manager: EntityManager, ids: string[]) {
    if (!ids.length) return [];
    const authors = await manager.findBy(User, { id: In(ids) });
    if (authors.length !== ids.length) throw new BadRequestException('Select existing users as authors');
    return authors;
  }

  private assertAuthors(authors: User[], coAuthors?: string[]) {
    if (!authors.length && !coAuthors?.length) throw new BadRequestException('Add at least one author');
  }

  private async manage(manager: EntityManager, user: User, id: string) {
    const publication = await manager.findOne(Publication, { where: { id }, lock: { mode: 'pessimistic_write' } });
    if (!publication) throw new NotFoundException('Publication not found');
    if (user.role !== Role.ADMIN && publication.createdById !== user.id) {
      throw new ForbiddenException('Only the creator or an administrator can change this publication');
    }
    return publication;
  }

  private async save(manager: EntityManager, publication: Publication) {
    try {
      const saved = await manager.save(Publication, publication);
      return this.detail(saved.id, manager);
    } catch (error) {
      if (error instanceof QueryFailedError &&
          (error.driverError as { constraint?: string }).constraint === 'UQ_publications_doi') {
        throw new ConflictException('This DOI is already registered');
      }
      throw error;
    }
  }

  private readQuery(manager: EntityManager) {
    return manager.createQueryBuilder(Publication, 'p').leftJoin('p.authors', 'author')
      .addSelect(['author.id', 'author.firstName', 'author.lastName'])
      .leftJoin('p.project', 'project').addSelect(['project.id', 'project.title']);
  }
}

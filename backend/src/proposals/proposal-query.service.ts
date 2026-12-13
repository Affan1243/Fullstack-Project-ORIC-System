import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, SelectQueryBuilder } from 'typeorm';
import { PaginationDto } from '../common/dto/pagination.dto';
import { pageResult } from '../common/pagination';
import { Role, User } from '../users/entities/user.entity';
import { ProposalQueryDto } from './dto/proposal-query.dto';
import { Proposal } from './entities/proposal.entity';
import { Review } from './entities/review.entity';

const reviewerScope = `EXISTS (SELECT 1 FROM reviews scope
  WHERE scope."proposalId" = p.id AND scope."reviewerId" = :userId)`;

@Injectable()
export class ProposalQueryService {
  constructor(
    @InjectRepository(Proposal) private readonly proposals: Repository<Proposal>,
    @InjectRepository(Review) private readonly reviews: Repository<Review>,
  ) {}

  async list(user: User, filters: ProposalQueryDto) {
    const { search, status, department, sortBy, sortOrder, page, limit } = filters;
    const query = this.visible(user, this.proposals.createQueryBuilder('p'))
      .leftJoin('p.submittedBy', 'owner').addSelect(['owner.id', 'owner.firstName', 'owner.lastName']);
    if (search) query.andWhere("strpos(lower(concat(p.title, ' ', p.abstract, ' ', array_to_string(p.keywords, ' '))), lower(:search)) > 0", { search });
    if (status) query.andWhere('p.status = :status', { status });
    if (department) query.andWhere('strpos(lower(p.department), lower(:department)) > 0', { department });
    const [data, total] = await query.orderBy(`p.${sortBy}`, sortOrder).addOrderBy('p.id', 'ASC')
      .skip((page - 1) * limit).take(limit).getManyAndCount();
    return pageResult(data, total, filters);
  }

  async detail(user: User, id: string) {
    const query = this.visible(user, this.proposals.createQueryBuilder('p'), true)
      .andWhere('p.id = :id', { id })
      .leftJoin('p.submittedBy', 'owner').addSelect(['owner.id', 'owner.firstName', 'owner.lastName'])
      .leftJoin('p.supervisor', 'supervisor').addSelect(['supervisor.id', 'supervisor.firstName', 'supervisor.lastName'])
      .leftJoinAndSelect('p.reviews', 'review', user.role === Role.REVIEWER ? 'review.reviewerId = :userId' : undefined)
      .leftJoin('review.reviewer', 'reviewer').addSelect(['reviewer.id', 'reviewer.firstName', 'reviewer.lastName'])
      .orderBy('review.dueDate', 'ASC').addOrderBy('review.id', 'ASC');
    const proposal = await query.getOne();
    if (!proposal) throw new NotFoundException('Proposal not found');
    return proposal;
  }

  async queue(userId: string, filters: PaginationDto) {
    const { page, limit } = filters;
    const [data, total] = await this.reviews.findAndCount({
      where: { reviewerId: userId }, relations: { proposal: true },
      order: { submittedAt: { direction: 'ASC', nulls: 'FIRST' }, dueDate: 'ASC', id: 'ASC' },
      skip: (page - 1) * limit, take: limit,
    });
    return pageResult(data, total, filters);
  }

  async pdf(user: User, id: string) {
    const query = this.proposals.createQueryBuilder('p').select(['p.pdfStoredName', 'p.pdfOriginalName'])
      .where('p.id = :id AND p.pdfStoredName IS NOT NULL', { id });
    if (user.role !== Role.ADMIN) {
      const assignment = user.role === Role.REVIEWER ? ` OR ${reviewerScope}` : '';
      query.andWhere(`(p.submittedById = :userId OR p.supervisorId = :userId${assignment})`, { userId: user.id });
    }
    const proposal = await query.getOne();
    if (!proposal?.pdfStoredName || !proposal.pdfOriginalName) throw new NotFoundException('Proposal PDF not found');
    return { storedName: proposal.pdfStoredName, originalName: proposal.pdfOriginalName };
  }

  private visible(user: User, query: SelectQueryBuilder<Proposal>, includeSupervised = false) {
    if (user.role === Role.ADMIN) return query;
    if (user.role === Role.REVIEWER) {
      return query.andWhere(reviewerScope, { userId: user.id });
    }
    if (includeSupervised && user.role === Role.SUPERVISOR) {
      return query.andWhere('(p.submittedById = :userId OR p.supervisorId = :userId)', { userId: user.id });
    }
    return query.andWhere('p.submittedById = :userId', { userId: user.id });
  }
}

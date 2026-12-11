import { PaginationDto } from './dto/pagination.dto';

export function pageResult<T>(data: T[], total: number, { page, limit }: PaginationDto) {
  return { data, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
}

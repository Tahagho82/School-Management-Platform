import { BadRequestException } from '@nestjs/common';

export interface PaginationQuery {
  page?: number | string;
  limit?: number | string;
  search?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface PaginatedResult<T> {
  items: T[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export function parsePagination(query: { page?: number | string; limit?: number | string }) {
  const isPaginated = query.page !== undefined || query.limit !== undefined;
  if (!isPaginated) {
    return {
      isPaginated: false,
      page: 1,
      limit: 20,
      skip: 0,
    };
  }

  const maxLimit = process.env.MAX_PAGE_SIZE ? parseInt(process.env.MAX_PAGE_SIZE, 10) : 100;

  let page = 1;
  if (query.page !== undefined) {
    const parsedPage = Number(query.page);
    if (isNaN(parsedPage) || !Number.isInteger(parsedPage) || parsedPage < 1) {
      throw new BadRequestException('شماره صفحه نامعتبر است (باید عدد صحیح بزرگتر یا مساوی ۱ باشد)');
    }
    page = parsedPage;
  }

  let limit = 20;
  if (query.limit !== undefined) {
    const parsedLimit = Number(query.limit);
    if (isNaN(parsedLimit) || !Number.isInteger(parsedLimit) || parsedLimit < 1) {
      throw new BadRequestException('تعداد رکوردهای درخواستی نامعتبر است (باید عدد صحیح بزرگتر یا مساوی ۱ باشد)');
    }
    if (parsedLimit > maxLimit) {
      throw new BadRequestException(`تعداد رکوردهای درخواستی نمی‌تواند بیشتر از سقف مجاز (${maxLimit}) باشد`);
    }
    limit = parsedLimit;
  }

  const skip = (page - 1) * limit;

  return {
    isPaginated: true,
    page,
    limit,
    skip,
  };
}

export function paginateResponse<T>(
  items: T[],
  total: number,
  page: number,
  limit: number,
  isPaginated: boolean,
): T[] | PaginatedResult<T> {
  if (!isPaginated) {
    return items;
  }
  return {
    items,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

/**
 * Pagination DTOs — API query/response use snake_case.
 */

import {
  ApiPaginationMeta,
  buildPaginationMeta,
} from '@application/helpers/pagination.helper';

export interface PaginationRequestDTO {
  page?: number;
  per_page?: number;
  sort_by?: string;
  sort_order?: 'ASC' | 'DESC';
  search?: string;
}

export type PaginationMetaDTO = ApiPaginationMeta;

export class PaginatedResponseDTO<T> {
  data: T[];
  pagination: PaginationMetaDTO;

  constructor(data: T[], totalRecords: number, page: number, perPage: number) {
    this.data = data;
    this.pagination = buildPaginationMeta(page, perPage, totalRecords);
  }

  static create<T>(
    data: T[],
    totalRecords: number,
    page: number,
    perPage: number
  ): PaginatedResponseDTO<T> {
    return new PaginatedResponseDTO(data, totalRecords, page, perPage);
  }
}

export interface CursorPaginationRequestDTO {
  cursor?: string;
  per_page?: number;
  direction?: 'forward' | 'backward';
}

export interface CursorPaginationMetaDTO {
  next_cursor: string | null;
  previous_cursor: string | null;
  has_more: boolean;
}
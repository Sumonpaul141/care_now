import type { ErrorCode } from '../enums/error-code.enum';
import type { PaginationMetaDto } from './pagination-meta.dto';

export interface ErrorDetailDto {
  field: string;
  constraints: string[];
}

export interface ApiErrorBodyDto {
  code: ErrorCode;
  details: ErrorDetailDto[] | null;
  timestamp: string;
  path: string;
  requestId: string;
}

export interface ApiSuccessResponseDto<T> {
  success: true;
  statusCode: number;
  message: string;
  data: T;
  meta: PaginationMetaDto | null;
  error: null;
}

export interface ApiErrorResponseDto {
  success: false;
  statusCode: number;
  message: string;
  data: null;
  meta: null;
  error: ApiErrorBodyDto;
}

export type ApiEnvelope<T> = ApiSuccessResponseDto<T> | ApiErrorResponseDto;

/** A controller result shaped like this is split into `data` and `meta`. */
export interface PaginatedResult<T> {
  items: T[];
  meta: PaginationMetaDto;
}

export function isEnvelope(value: unknown): value is ApiEnvelope<unknown> {
  return typeof value === 'object' && value !== null && 'success' in value;
}

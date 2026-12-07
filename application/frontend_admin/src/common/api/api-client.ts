import { API_BASE_URL } from '@/common/constants/app.constants';
import type {
  ApiErrorResponse,
  ApiSuccessResponse,
  PaginationMeta,
} from '@/common/types/api-response.types';
import { ApiError } from './api-error';

export interface AuthHandlers {
  /** Returns the current access token, or null when signed out. */
  getAccessToken?: () => string | null;
  /** Rotates tokens and returns a new access token, or null when refresh failed. */
  refresh?: () => Promise<string | null>;
}

export interface RequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  locale?: string;
  skipAuth?: boolean;
}

export interface ApiResult<T> {
  data: T;
  meta: PaginationMeta | null;
}

let authHandlers: AuthHandlers = {};
let inFlightRefresh: Promise<string | null> | null = null;

/** Wired once by the auth provider (TASK-005). */
export function setAuthHandlers(handlers: AuthHandlers): void {
  authHandlers = handlers;
}

async function rotateAccessToken(): Promise<string | null> {
  if (!authHandlers.refresh) return null;
  inFlightRefresh ??= authHandlers.refresh().finally(() => {
    inFlightRefresh = null;
  });
  return inFlightRefresh;
}

/**
 * Single request path for the whole app.
 *
 * - Attaches the bearer token and `Accept-Language`.
 * - Retries once after a token refresh on `AUTH_TOKEN_EXPIRED`.
 * - Unwraps `{ success, statusCode, message, data, meta, error }`.
 * - Throws `ApiError` for business errors and transport failures.
 */
export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<ApiResult<T>> {
  const response = await send<T>(path, options, false);
  return response;
}

async function send<T>(
  path: string,
  options: RequestOptions,
  isRetry: boolean,
): Promise<ApiResult<T>> {
  const { body, locale, skipAuth, headers, ...rest } = options;
  const isFormData = body instanceof FormData;
  const requestHeaders = new Headers(headers);

  if (body !== undefined && !isFormData) {
    requestHeaders.set('Content-Type', 'application/json');
  }
  if (locale) {
    requestHeaders.set('Accept-Language', locale);
  }
  if (!skipAuth) {
    const token = authHandlers.getAccessToken?.() ?? null;
    if (token) requestHeaders.set('Authorization', `Bearer ${token}`);
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...rest,
      headers: requestHeaders,
      body: body === undefined ? undefined : isFormData ? body : JSON.stringify(body),
    });
  } catch {
    throw new ApiError('COMMON_NETWORK_ERROR', 'Cannot reach the server.', 0);
  }

  const payload = await readJson(response);

  if (response.status === 401 && !isRetry && payload?.error?.code === 'AUTH_TOKEN_EXPIRED') {
    const token = await rotateAccessToken();
    if (token) return send<T>(path, options, true);
  }

  if (!response.ok || payload?.success === false) {
    throw toApiError(response, payload);
  }

  const success = payload as ApiSuccessResponse<T> | null;
  if (!success || success.success !== true) {
    throw new ApiError('COMMON_INVALID_RESPONSE', 'Unexpected server response.', response.status);
  }

  return { data: success.data, meta: success.meta };
}

async function readJson(response: Response): Promise<ApiSuccessResponse<unknown> | ApiErrorResponse | null> {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text) as ApiSuccessResponse<unknown> | ApiErrorResponse;
  } catch {
    return null;
  }
}

function toApiError(response: Response, payload: ApiSuccessResponse<unknown> | ApiErrorResponse | null): ApiError {
  if (payload && payload.success === false) {
    return new ApiError(
      payload.error.code,
      payload.message,
      payload.statusCode,
      payload.error.details,
    );
  }
  return new ApiError(
    response.status >= 500 ? 'COMMON_INTERNAL_ERROR' : 'COMMON_REQUEST_FAILED',
    response.statusText || 'Request failed.',
    response.status,
  );
}

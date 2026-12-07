import { ApiError } from '@/common/api/api-error';

interface ValidationDetail {
  field: string;
  constraints: string[];
}

function isValidationDetail(value: unknown): value is ValidationDetail {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as ValidationDetail).field === 'string' &&
    Array.isArray((value as ValidationDetail).constraints)
  );
}

/**
 * Maps backend `VALIDATION_ERROR` details (`error.details[].field`) onto form
 * fields. Unknown shapes return an empty record.
 */
export function fieldErrorsFrom(error: unknown): Record<string, string> {
  if (!(error instanceof ApiError) || !Array.isArray(error.details)) return {};

  return (error.details as unknown[]).reduce<Record<string, string>>((fields, detail) => {
    if (!isValidationDetail(detail)) return fields;
    const message = detail.constraints.find((item) => item.trim().length > 0);
    if (message && !fields[detail.field]) fields[detail.field] = message;
    return fields;
  }, {});
}

export function messageOf(error: unknown, fallback: string): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

/**
 * Only allow same-origin app paths as post-login destinations, which blocks
 * open redirects through the `next` query parameter.
 */
export function safeRedirectPath(value: string | undefined, fallback: string): string {
  if (!value) return fallback;
  if (!value.startsWith('/') || value.startsWith('//')) return fallback;
  return value;
}

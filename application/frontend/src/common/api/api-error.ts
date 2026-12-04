export class ApiError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly statusCode: number,
    readonly details?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
  }

  get isValidation(): boolean {
    return this.code === 'VALIDATION_ERROR';
  }

  get isAuthError(): boolean {
    return this.code.startsWith('AUTH_');
  }
}

import { randomUUID } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';

const HEADER = 'x-request-id';

/**
 * Reuses an incoming `x-request-id` or creates one, then echoes it back and
 * makes it available to the error envelope.
 */
export function requestIdMiddleware(request: Request, response: Response, next: NextFunction): void {
  const incoming = request.header(HEADER)?.trim();
  request.requestId = incoming ? incoming.slice(0, 100) : randomUUID();
  response.setHeader(HEADER, request.requestId);
  next();
}

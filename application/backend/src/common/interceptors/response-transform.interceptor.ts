import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Response } from 'express';
import { map, type Observable } from 'rxjs';
import {
  isEnvelope,
  type ApiSuccessResponseDto,
  type PaginatedResult,
} from '../dtos/api-response.dto';
import type { PaginationMetaDto } from '../dtos/pagination-meta.dto';
import { RESPONSE_MESSAGE_KEY } from '../decorators/response-message.decorator';
import { SKIP_ENVELOPE_KEY } from '../decorators/skip-envelope.decorator';

type HandlerResult<T> = T | ApiSuccessResponseDto<T>;

/** Wraps every successful handler result in the success envelope (ProjectStructure §3.1). */
@Injectable()
export class ResponseTransformInterceptor<T> implements NestInterceptor<T, HandlerResult<T>> {
  constructor(private readonly reflector: Reflector) {}

  intercept(context: ExecutionContext, next: CallHandler<T>): Observable<HandlerResult<T>> {
    const skip = this.reflector.getAllAndOverride<boolean>(SKIP_ENVELOPE_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (skip) return next.handle();

    const message = this.reflector.getAllAndOverride<string>(RESPONSE_MESSAGE_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    const response = context.switchToHttp().getResponse<Response>();

    return next.handle().pipe(
      map((result) => {
        if (isEnvelope(result)) return result;

        const { data, meta } = this.split(result);
        return {
          success: true,
          statusCode: response.statusCode,
          message: message ?? this.defaultMessage(response.statusCode),
          data: data as T,
          meta,
          error: null,
        };
      }),
    );
  }

  private split(result: T): { data: unknown; meta: PaginationMetaDto | null } {
    if (
      typeof result === 'object' &&
      result !== null &&
      'items' in result &&
      'meta' in result
    ) {
      const paginated = result as unknown as PaginatedResult<unknown>;
      return { data: paginated.items, meta: paginated.meta };
    }
    return { data: result ?? null, meta: null };
  }

  private defaultMessage(statusCode: number): string {
    return statusCode === 201 ? 'Created' : 'OK';
  }
}

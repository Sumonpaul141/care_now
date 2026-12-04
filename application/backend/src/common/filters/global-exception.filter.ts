import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { Request, Response } from 'express';
import type {
  ApiErrorResponseDto,
  ErrorDetailDto,
} from '../dtos/api-response.dto';
import { ErrorCode } from '../enums/error-code.enum';
import { AppException } from '../exceptions/app.exception';

interface ResolvedError {
  status: number;
  code: ErrorCode;
  message: string;
  details: ErrorDetailDto[] | null;
}

/** Turns every thrown error into the single error envelope (ProjectStructure §3.2). */
@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const context = host.switchToHttp();
    const request = context.getRequest<Request>();
    const response = context.getResponse<Response>();
    const resolved = this.resolve(exception);

    if (resolved.status >= HttpStatus.INTERNAL_SERVER_ERROR) {
      this.logger.error(
        `${request.method} ${request.originalUrl} ${resolved.code}`,
        exception instanceof Error ? exception.stack : undefined,
      );
    }

    const body: ApiErrorResponseDto = {
      success: false,
      statusCode: resolved.status,
      message: resolved.message,
      data: null,
      meta: null,
      error: {
        code: resolved.code,
        details: resolved.details,
        timestamp: new Date().toISOString(),
        path: request.originalUrl,
        requestId: request.requestId ?? 'unknown',
      },
    };

    response.status(resolved.status).json(body);
  }

  private resolve(exception: unknown): ResolvedError {
    if (exception instanceof AppException) {
      return {
        status: exception.getStatus(),
        code: exception.errorCode,
        message: exception.message,
        details: exception.details,
      };
    }

    if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      return this.resolvePrisma(exception);
    }

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      return {
        status,
        code: this.codeForStatus(status),
        message: this.httpMessage(exception),
        details: null,
      };
    }

    return {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      code: ErrorCode.COMMON_INTERNAL_ERROR,
      message: 'An unexpected error occurred.',
      details: null,
    };
  }

  private resolvePrisma(error: Prisma.PrismaClientKnownRequestError): ResolvedError {
    switch (error.code) {
      case 'P2002':
        return {
          status: HttpStatus.CONFLICT,
          code: ErrorCode.COMMON_CONFLICT,
          message: 'A record with these values already exists.',
          details: null,
        };
      case 'P2025':
        return {
          status: HttpStatus.NOT_FOUND,
          code: ErrorCode.COMMON_NOT_FOUND,
          message: 'Record not found.',
          details: null,
        };
      case 'P2003':
      case 'P2014':
        return {
          status: HttpStatus.CONFLICT,
          code: ErrorCode.COMMON_CONFLICT,
          message: 'This change conflicts with existing data.',
          details: null,
        };
      default:
        return {
          status: HttpStatus.INTERNAL_SERVER_ERROR,
          code: ErrorCode.COMMON_INTERNAL_ERROR,
          message: 'A database error occurred.',
          details: null,
        };
    }
  }

  private httpMessage(exception: HttpException): string {
    const body = exception.getResponse();
    if (typeof body === 'string') return body;
    if (typeof body === 'object' && body !== null && 'message' in body) {
      const { message } = body as { message: unknown };
      if (Array.isArray(message)) return message.join('; ');
      if (typeof message === 'string') return message;
    }
    return exception.message;
  }

  private codeForStatus(status: number): ErrorCode {
    switch (status) {
      case HttpStatus.BAD_REQUEST:
        return ErrorCode.VALIDATION_ERROR;
      case HttpStatus.UNAUTHORIZED:
        return ErrorCode.AUTH_UNAUTHORIZED;
      case HttpStatus.FORBIDDEN:
        return ErrorCode.AUTH_FORBIDDEN;
      case HttpStatus.NOT_FOUND:
        return ErrorCode.COMMON_NOT_FOUND;
      case HttpStatus.CONFLICT:
        return ErrorCode.COMMON_CONFLICT;
      case HttpStatus.TOO_MANY_REQUESTS:
        return ErrorCode.COMMON_RATE_LIMITED;
      default:
        return status >= HttpStatus.INTERNAL_SERVER_ERROR
          ? ErrorCode.COMMON_INTERNAL_ERROR
          : ErrorCode.VALIDATION_ERROR;
    }
  }
}

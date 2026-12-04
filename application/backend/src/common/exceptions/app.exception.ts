import { HttpException, HttpStatus } from '@nestjs/common';
import type { ErrorDetailDto } from '../dtos/api-response.dto';
import { ErrorCode } from '../enums/error-code.enum';

/** Thrown by services and pipes; the global filter turns it into the error envelope. */
export class AppException extends HttpException {
  constructor(
    readonly errorCode: ErrorCode,
    message: string,
    status: HttpStatus = HttpStatus.BAD_REQUEST,
    readonly details: ErrorDetailDto[] | null = null,
  ) {
    super(message, status);
  }
}

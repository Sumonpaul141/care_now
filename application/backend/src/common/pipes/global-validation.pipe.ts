import { HttpStatus, ValidationPipe, type ValidationError } from '@nestjs/common';
import type { ErrorDetailDto } from '../dtos/api-response.dto';
import { ErrorCode } from '../enums/error-code.enum';
import { AppException } from '../exceptions/app.exception';

function toDetails(errors: ValidationError[], parentPath = ''): ErrorDetailDto[] {
  return errors.flatMap((error) => {
    const path = parentPath ? `${parentPath}.${error.property}` : error.property;
    const own: ErrorDetailDto[] = error.constraints
      ? [{ field: path, constraints: Object.values(error.constraints) }]
      : [];
    const children = error.children?.length ? toDetails(error.children, path) : [];
    return [...own, ...children];
  });
}

/**
 * Global input validation: strips unknown fields, converts primitives and
 * reports per-field messages through `error.details`.
 */
export class GlobalValidationPipe extends ValidationPipe {
  constructor() {
    super({
      whitelist: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
      stopAtFirstError: false,
      exceptionFactory: (errors: ValidationError[]) =>
        new AppException(
          ErrorCode.VALIDATION_ERROR,
          'Validation failed',
          HttpStatus.BAD_REQUEST,
          toDetails(errors),
        ),
    });
  }
}

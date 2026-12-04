import { type CanActivate, type ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import { ErrorCode } from '../enums/error-code.enum';
import { AppException } from '../exceptions/app.exception';
import { TokenService } from '../../shared/security/token.service';

/** Deny-by-default authentication; opt out with `@Public()` (FR-AUTH-04). */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly tokens: TokenService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const request = context.switchToHttp().getRequest<Request>();
    const header = request.headers.authorization;
    if (!header?.startsWith('Bearer ')) {
      throw new AppException(ErrorCode.AUTH_UNAUTHORIZED, 'Authentication required.', 401);
    }

    const token = header.slice('Bearer '.length).trim();
    if (!token) {
      throw new AppException(ErrorCode.AUTH_UNAUTHORIZED, 'Authentication required.', 401);
    }

    const payload = await this.tokens.verifyAccessToken(token);
    request.user = { id: payload.sub, role: payload.role, phone: payload.phone };
    return true;
  }
}

import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { createHash, randomUUID } from 'node:crypto';
import type { UserRole } from '@prisma/client';
import { ErrorCode } from '../../common/enums/error-code.enum';
import { AppException } from '../../common/exceptions/app.exception';
import type { AuthUser } from '../../common/types/auth-user.type';
import type { EnvConfig } from '../config/env.validation';

export interface AccessTokenPayload {
  sub: string;
  role: UserRole;
  phone: string;
  type: 'access';
}

export interface RefreshTokenPayload {
  sub: string;
  role: UserRole;
  phone: string;
  type: 'refresh';
  jti: string;
}

export interface PasswordResetPayload {
  sub: string;
  type: 'password_reset';
}

export interface IssuedTokenPair {
  accessToken: string;
  refreshToken: string;
  refreshExpiresAt: Date;
}

/** Signs and verifies JWTs, and hashes refresh tokens for storage (NFR-SEC-03). */
@Injectable()
export class TokenService {
  constructor(
    private readonly jwt: JwtService,
    private readonly config: ConfigService<EnvConfig, true>,
  ) {}

  async issuePair(user: AuthUser): Promise<IssuedTokenPair> {
    const accessSecret = this.config.get('JWT_ACCESS_SECRET', { infer: true });
    const refreshSecret = this.config.get('JWT_REFRESH_SECRET', { infer: true });

    const [accessToken, refreshToken] = await Promise.all([
      this.jwt.signAsync(
        { sub: user.id, role: user.role, phone: user.phone, type: 'access' } satisfies AccessTokenPayload,
        { secret: accessSecret, expiresIn: this.accessTtl() },
      ),
      this.jwt.signAsync(
        {
          sub: user.id,
          role: user.role,
          phone: user.phone,
          type: 'refresh',
          jti: randomUUID(),
        } satisfies RefreshTokenPayload,
        { secret: refreshSecret, expiresIn: this.refreshTtl() },
      ),
    ]);

    return {
      accessToken,
      refreshToken,
      refreshExpiresAt: this.expiryOf(refreshToken),
    };
  }

  async issuePasswordResetToken(userId: string): Promise<{ token: string; expiresAt: Date }> {
    const token = await this.jwt.signAsync(
      { sub: userId, type: 'password_reset' } satisfies PasswordResetPayload,
      { secret: this.config.get('JWT_ACCESS_SECRET', { infer: true }), expiresIn: '10m' },
    );
    return { token, expiresAt: this.expiryOf(token) };
  }

  async verifyAccessToken(token: string): Promise<AccessTokenPayload> {
    const payload = await this.verify<AccessTokenPayload>(token, 'JWT_ACCESS_SECRET');
    if (payload.type !== 'access') {
      throw new AppException(ErrorCode.AUTH_UNAUTHORIZED, 'Invalid access token.', 401);
    }
    return payload;
  }

  async verifyRefreshToken(token: string): Promise<RefreshTokenPayload> {
    const payload = await this.verify<RefreshTokenPayload>(token, 'JWT_REFRESH_SECRET');
    if (payload.type !== 'refresh') {
      throw new AppException(ErrorCode.AUTH_REFRESH_INVALID, 'Invalid refresh token.', 401);
    }
    return payload;
  }

  async verifyPasswordResetToken(token: string): Promise<PasswordResetPayload> {
    const payload = await this.verify<PasswordResetPayload>(token, 'JWT_ACCESS_SECRET');
    if (payload.type !== 'password_reset') {
      throw new AppException(
        ErrorCode.AUTH_PASSWORD_RESET_INVALID,
        'Invalid password reset token.',
        401,
      );
    }
    return payload;
  }

  hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  private async verify<T extends object>(
    token: string,
    secretKey: 'JWT_ACCESS_SECRET' | 'JWT_REFRESH_SECRET',
  ): Promise<T> {
    try {
      return await this.jwt.verifyAsync<T>(token, {
        secret: this.config.get(secretKey, { infer: true }),
      });
    } catch (error) {
      const expired = error instanceof Error && error.name === 'TokenExpiredError';
      if (secretKey === 'JWT_REFRESH_SECRET') {
        throw new AppException(ErrorCode.AUTH_REFRESH_INVALID, 'Refresh token is invalid or expired.', 401);
      }
      throw new AppException(
        expired ? ErrorCode.AUTH_TOKEN_EXPIRED : ErrorCode.AUTH_UNAUTHORIZED,
        expired ? 'Access token expired.' : 'Invalid access token.',
        401,
      );
    }
  }

  /** @nestjs/jwt types `expiresIn` as a literal union; config supplies the same runtime format. */
  private accessTtl(): number {
    return this.config.get('JWT_ACCESS_TTL', { infer: true }) as unknown as number;
  }

  private refreshTtl(): number {
    return this.config.get('JWT_REFRESH_TTL', { infer: true }) as unknown as number;
  }

  private expiryOf(token: string): Date {
    const decoded = this.jwt.decode(token) as { exp?: number } | null;
    if (!decoded?.exp) {
      throw new Error('Signed token has no expiry');
    }
    return new Date(decoded.exp * 1000);
  }
}

import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { OtpPurpose } from '@prisma/client';
import { randomInt } from 'node:crypto';
import { ErrorCode } from '../../../common/enums/error-code.enum';
import { AppException } from '../../../common/exceptions/app.exception';
import type { DbClient } from '../../../shared/database/database.types';
import type { EnvConfig } from '../../../shared/config/env.validation';
import { PasswordService } from '../../../shared/security/password.service';
import {
  OTP_CODE_LENGTH,
  OTP_MAX_ATTEMPTS,
  OTP_MAX_SENDS_PER_WINDOW,
  OTP_RATE_WINDOW_MS,
  OTP_TTL_MS,
} from '../auth.constants';
import type { OtpModel } from '../models/otp.model';
import { OtpRepository } from '../repositories/otp.repository';

export interface IssuedOtp {
  otp: OtpModel;
  devCode?: string;
}

@Injectable()
export class OtpService {
  private readonly logger = new Logger(OtpService.name);
  private readonly exposeCode: boolean;

  constructor(
    private readonly otpRepository: OtpRepository,
    private readonly passwordService: PasswordService,
    config: ConfigService<EnvConfig, true>,
  ) {
    this.exposeCode = config.get('NODE_ENV', { infer: true }) !== 'production';
  }

  /** FR-AUTH-03: 6 digits, 5-minute expiry, 3 sends per target per 15 minutes. */
  async issue(
    userId: string | null,
    target: string,
    purpose: OtpPurpose,
    db?: DbClient,
  ): Promise<IssuedOtp> {
    const since = new Date(Date.now() - OTP_RATE_WINDOW_MS);
    const sent = await this.otpRepository.countSentSince(target, since, db);
    if (sent >= OTP_MAX_SENDS_PER_WINDOW) {
      throw new AppException(
        ErrorCode.AUTH_OTP_RATE_LIMITED,
        'Too many verification codes requested. Try again in 15 minutes.',
        429,
      );
    }

    const code = this.generateCode();
    const codeHash = await this.passwordService.hashOtp(code);
    const otp = await this.otpRepository.create(
      {
        userId,
        target,
        purpose,
        codeHash,
        expiresAt: new Date(Date.now() + OTP_TTL_MS),
      },
      db,
    );

    if (this.exposeCode) {
      this.logger.log(`OTP ${purpose} for ${this.mask(target)}: ${code}`);
    }

    return { otp, devCode: this.exposeCode ? code : undefined };
  }

  async verify(
    target: string,
    purpose: OtpPurpose,
    code: string,
    db?: DbClient,
  ): Promise<OtpModel> {
    const otp = await this.otpRepository.findLatest(target, purpose, db);
    if (!otp) {
      throw this.invalid('No active code exists for this contact. Request a new one.');
    }
    if (otp.expiresAt.getTime() <= Date.now()) {
      throw this.invalid('This code has expired. Request a new one.');
    }
    if (otp.attempts >= OTP_MAX_ATTEMPTS) {
      throw this.invalid('Too many incorrect attempts. Request a new code.');
    }

    const matches = await this.passwordService.compareOtp(code, otp.codeHash);
    if (!matches) {
      await this.otpRepository.incrementAttempts(otp.id, db);
      const remaining = OTP_MAX_ATTEMPTS - otp.attempts - 1;
      throw this.invalid(
        remaining > 0
          ? `Incorrect code. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining.`
          : 'Incorrect code. Request a new one.',
      );
    }

    await this.otpRepository.consume(otp.id, new Date(), db);
    return otp;
  }

  private generateCode(): string {
    return randomInt(0, 10 ** OTP_CODE_LENGTH)
      .toString()
      .padStart(OTP_CODE_LENGTH, '0');
  }

  private invalid(message: string): AppException {
    return new AppException(ErrorCode.AUTH_INVALID_OTP, message, 400);
  }

  private mask(target: string): string {
    if (target.length <= 4) return '***';
    return `${'*'.repeat(Math.max(0, target.length - 4))}${target.slice(-4)}`;
  }
}

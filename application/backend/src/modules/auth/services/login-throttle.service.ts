import { Injectable } from '@nestjs/common';
import { ErrorCode } from '../../../common/enums/error-code.enum';
import { AppException } from '../../../common/exceptions/app.exception';
import { LOGIN_LOCK_MS, LOGIN_MAX_FAILURES } from '../auth.constants';

interface AttemptState {
  failures: number;
  lockedUntil: number;
}

/**
 * In-process login lockout (FR-AUTH-05). Phase 1 has no Redis, so state is
 * per instance and resets on restart.
 */
@Injectable()
export class LoginThrottleService {
  private readonly attempts = new Map<string, AttemptState>();

  assertAllowed(identifier: string, ipAddress: string): void {
    const now = Date.now();
    for (const key of this.keys(identifier, ipAddress)) {
      const state = this.attempts.get(key);
      if (state?.lockedUntil && state.lockedUntil > now) {
        const minutes = Math.ceil((state.lockedUntil - now) / 60_000);
        throw new AppException(
          ErrorCode.AUTH_ACCOUNT_LOCKED,
          `Too many failed logins. Try again in ${minutes} minute${minutes === 1 ? '' : 's'}.`,
          429,
        );
      }
    }
  }

  recordFailure(identifier: string, ipAddress: string): void {
    const now = Date.now();
    for (const key of this.keys(identifier, ipAddress)) {
      const state = this.attempts.get(key);
      if (!state || (state.lockedUntil > 0 && state.lockedUntil <= now)) {
        this.attempts.set(key, { failures: 1, lockedUntil: 0 });
        continue;
      }
      const failures = state.failures + 1;
      this.attempts.set(key, {
        failures,
        lockedUntil: failures >= LOGIN_MAX_FAILURES ? now + LOGIN_LOCK_MS : 0,
      });
    }
  }

  clear(identifier: string, ipAddress: string): void {
    for (const key of this.keys(identifier, ipAddress)) {
      this.attempts.delete(key);
    }
  }

  private keys(identifier: string, ipAddress: string): string[] {
    return [`id:${identifier}`, `ip:${ipAddress}`];
  }
}

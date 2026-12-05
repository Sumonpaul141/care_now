import { HttpStatus, Injectable } from '@nestjs/common';
import { OtpPurpose } from '@prisma/client';
import { ErrorCode } from '../../../common/enums/error-code.enum';
import { AppException } from '../../../common/exceptions/app.exception';
import type { AuthUser } from '../../../common/types/auth-user.type';
import { isBangladeshPhone, isEmailLike, normalizePhone } from '../../../common/utils/phone.util';
import { TransactionService } from '../../../shared/database/transaction.service';
import { PasswordService } from '../../../shared/security/password.service';
import { TokenService } from '../../../shared/security/token.service';
import type {
  AuthResponseDto,
  AuthTokensDto,
  OtpChallengeResponseDto,
} from '../dtos/response/auth.response.dto';
import type { UserResponseDto } from '../dtos/response/user.response.dto';
import type {
  LoginRequestDto,
  LogoutRequestDto,
  RefreshRequestDto,
  RequestContactChangeRequestDto,
  ResetPasswordRequestDto,
  UpdateProfileRequestDto,
} from '../dtos/request/credentials.request.dto';
import type { RegisterRequestDto } from '../dtos/request/register.request.dto';
import type { RequestOtpRequestDto } from '../dtos/request/request-otp.request.dto';
import type { VerifyOtpRequestDto } from '../dtos/request/verify-otp.request.dto';
import { toUserResponseDto } from '../mappers/user.mapper';
import type { UserModel } from '../models/user.model';
import { RefreshTokenRepository } from '../repositories/refresh-token.repository';
import { UserRepository } from '../repositories/user.repository';
import { LoginThrottleService } from './login-throttle.service';
import { type IssuedOtp, OtpService } from './otp.service';

export interface RequestContext {
  ipAddress: string;
  userAgent: string | null;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly refreshTokensRepository: RefreshTokenRepository,
    private readonly otpService: OtpService,
    private readonly throttleService: LoginThrottleService,
    private readonly tokenService: TokenService,
    private readonly passwordService: PasswordService,
    private readonly transactionService: TransactionService,
  ) {}

  async register(dto: RegisterRequestDto): Promise<OtpChallengeResponseDto> {
    const phone = normalizePhone(dto.phone);
    if (await this.userRepository.isPhoneTaken(phone)) {
      throw this.conflict('This phone number is already registered.');
    }
    const email = dto.email?.toLowerCase() ?? null;
    if (email && (await this.userRepository.isEmailTaken(email))) {
      throw this.conflict('This email address is already registered.');
    }

    const passwordHash = await this.passwordService.hashPassword(dto.password ?? "12345678");
    const issued = await this.transactionService.run(async (tx) => {
      const user = await this.userRepository.create(
        {
          fullName: dto.fullName.trim(),
          phone,
          email,
          passwordHash,
          preferredLocale: dto.preferredLocale ?? 'en',
        },
        tx,
      );
      return this.otpService.issue(user.id, user.phone, OtpPurpose.REGISTER, tx);
    });

    return this.toChallenge(issued);
  }

  async requestOtp(dto: RequestOtpRequestDto): Promise<OtpChallengeResponseDto> {
    if (dto.purpose === OtpPurpose.CONTACT_CHANGE) {
      throw this.validation(
        'purpose',
        'Use POST /auth/me/contact to change a phone number or email address.',
      );
    }

    const target = this.normalizeTarget(dto.target);
    const user = await this.userRepository.findByIdentifier(target);
    if (!user) {
      throw new AppException(
        ErrorCode.COMMON_NOT_FOUND,
        'No account was found for this contact.',
        HttpStatus.NOT_FOUND,
      );
    }
    this.assertActive(user);

    const issued = await this.otpService.issue(user.id, target, dto.purpose);
    return this.toChallenge(issued);
  }

  async verifyOtp(
    dto: VerifyOtpRequestDto,
    context: RequestContext,
  ): Promise<{
    user?: UserResponseDto;
    tokens?: AuthTokensDto;
    passwordReset?: { resetToken: string; expiresAt: Date };
  }> {
    const target = this.normalizeTarget(dto.target);
    const otp = await this.otpService.verify(target, dto.purpose, dto.code);
    if (!otp.userId) {
      throw new AppException(ErrorCode.AUTH_INVALID_OTP, 'Verification failed.', HttpStatus.BAD_REQUEST);
    }

    const user = await this.userRepository.findById(otp.userId);
    if (!user) {
      throw new AppException(ErrorCode.AUTH_INVALID_OTP, 'Verification failed.', HttpStatus.BAD_REQUEST);
    }
    this.assertActive(user);

    const now = new Date();
    switch (dto.purpose) {
      case OtpPurpose.REGISTER:
      case OtpPurpose.LOGIN: {
        const channel = this.channelOf(target, user);
        const verified = await this.userRepository.markVerified(user.id, channel, now);
        const loggedIn = await this.userRepository.updateLastLogin(user.id, now);
        const issued = await this.createSession(loggedIn, context);
        return { user: toUserResponseDto(verified), tokens: issued };
      }
      case OtpPurpose.PASSWORD_RESET: {
        const reset = await this.tokenService.issuePasswordResetToken(user.id);
        return { passwordReset: { resetToken: reset.token, expiresAt: reset.expiresAt } };
      }
      case OtpPurpose.CONTACT_CHANGE: {
        const channel = isBangladeshPhone(target) ? 'phone' : 'email';
        const updated = await this.userRepository.updateContact(
          user.id,
          channel === 'phone'
            ? { phone: target, phoneVerifiedAt: now }
            : { email: target, emailVerifiedAt: now },
        );
        return { user: toUserResponseDto(updated) };
      }
      default:
        throw new AppException(ErrorCode.AUTH_INVALID_OTP, 'Verification failed.', HttpStatus.BAD_REQUEST);
    }
  }

  async loginWithPassword(dto: LoginRequestDto, context: RequestContext): Promise<AuthResponseDto> {
    const identifier = this.normalizeIdentifier(dto.identifier);
    this.throttleService.assertAllowed(identifier, context.ipAddress);

    const user = await this.userRepository.findByIdentifier(identifier);
    if (!user || !user.passwordHash) {
      this.throttleService.recordFailure(identifier, context.ipAddress);
      throw this.invalidCredentials();
    }
    this.assertActive(user);

    const matches = await this.passwordService.comparePassword(dto.password, user.passwordHash);
    if (!matches) {
      this.throttleService.recordFailure(identifier, context.ipAddress);
      throw this.invalidCredentials();
    }
    this.throttleService.clear(identifier, context.ipAddress);

    const loggedIn = await this.userRepository.updateLastLogin(user.id, new Date());
    const issued = await this.createSession(loggedIn, context);
    return { user: toUserResponseDto(loggedIn), tokens: issued };
  }

  async refresh(dto: RefreshRequestDto, context: RequestContext): Promise<AuthTokensDto> {
    const payload = await this.tokenService.verifyRefreshToken(dto.refreshToken);
    const stored = await this.refreshTokensRepository.findByHash(this.tokenService.hashToken(dto.refreshToken));
    if (!stored || stored.revokedAt || stored.expiresAt.getTime() <= Date.now()) {
      throw new AppException(
        ErrorCode.AUTH_REFRESH_INVALID,
        'Refresh token is invalid or expired.',
        HttpStatus.UNAUTHORIZED,
      );
    }

    const user = await this.userRepository.findById(payload.sub);
    if (!user) {
      throw new AppException(
        ErrorCode.AUTH_REFRESH_INVALID,
        'Refresh token is invalid or expired.',
        HttpStatus.UNAUTHORIZED,
      );
    }
    this.assertActive(user);

    const pair = await this.tokenService.issuePair(this.principal(user));
    await this.transactionService.run(async (tx) => {
      const created = await this.refreshTokensRepository.create(
        {
          userId: user.id,
          tokenHash: this.tokenService.hashToken(pair.refreshToken),
          expiresAt: pair.refreshExpiresAt,
          userAgent: context.userAgent,
          ipAddress: context.ipAddress,
        },
        tx,
      );
      const revoked = await this.refreshTokensRepository.revokeIfActive(stored.id, created.id, new Date(), tx);
      if (!revoked) {
        throw new AppException(
          ErrorCode.AUTH_REFRESH_INVALID,
          'Refresh token has already been used.',
          HttpStatus.UNAUTHORIZED,
        );
      }
    });

    return this.toAuthTokens(pair.accessToken, pair.refreshToken);
  }

  async logout(dto: LogoutRequestDto): Promise<{ loggedOut: true }> {
    const stored = await this.refreshTokensRepository.findByHash(this.tokenService.hashToken(dto.refreshToken));
    if (stored && !stored.revokedAt) {
      await this.refreshTokensRepository.revokeIfActive(stored.id, null, new Date());
    }
    return { loggedOut: true };
  }

  async getProfile(userId: string): Promise<UserResponseDto> {
    const user = await this.requireUser(userId);
    return toUserResponseDto(user);
  }

  async updateProfile(userId: string, dto: UpdateProfileRequestDto): Promise<UserResponseDto> {
    await this.requireUser(userId);
    const updated = await this.userRepository.updateProfile(userId, {
      ...(dto.fullName !== undefined ? { fullName: dto.fullName.trim() } : {}),
      ...(dto.preferredLocale !== undefined ? { preferredLocale: dto.preferredLocale } : {}),
    });
    return toUserResponseDto(updated);
  }

  async requestContactChange(
    userId: string,
    dto: RequestContactChangeRequestDto,
  ): Promise<OtpChallengeResponseDto> {
    const user = await this.requireUser(userId);
    if (!dto.phone && !dto.email) {
      throw this.validation('phone', 'Provide a new phone number or email address.');
    }

    const phone = dto.phone ? normalizePhone(dto.phone) : undefined;
    const email = dto.email?.toLowerCase();
    if (phone && (await this.userRepository.isPhoneTaken(phone, user.id))) {
      throw this.conflict('This phone number is already registered.');
    }
    if (email && (await this.userRepository.isEmailTaken(email, user.id))) {
      throw this.conflict('This email address is already registered.');
    }

    const target = phone ?? email;
    if (!target) {
      throw this.validation('phone', 'Provide a new phone number or email address.');
    }

    const issued = await this.otpService.issue(user.id, target, OtpPurpose.CONTACT_CHANGE);
    return this.toChallenge(issued);
  }

  async resetPassword(dto: ResetPasswordRequestDto): Promise<{ reset: true }> {
    const payload = await this.tokenService.verifyPasswordResetToken(dto.resetToken);
    const user = await this.userRepository.findById(payload.sub);
    if (!user) {
      throw new AppException(
        ErrorCode.AUTH_PASSWORD_RESET_INVALID,
        'Password reset token is invalid or expired.',
        HttpStatus.UNAUTHORIZED,
      );
    }
    this.assertActive(user);

    const passwordHash = await this.passwordService.hashPassword(dto.newPassword);
    await this.transactionService.run(async (tx) => {
      await this.userRepository.updatePassword(user.id, passwordHash, tx);
      await this.refreshTokensRepository.revokeAllForUser(user.id, new Date(), tx);
    });
    return { reset: true };
  }

  private async createSession(user: UserModel, context: RequestContext): Promise<AuthTokensDto> {
    const pair = await this.tokenService.issuePair(this.principal(user));
    const stored = await this.refreshTokensRepository.create({
      userId: user.id,
      tokenHash: this.tokenService.hashToken(pair.refreshToken),
      expiresAt: pair.refreshExpiresAt,
      userAgent: context.userAgent,
      ipAddress: context.ipAddress,
    });
    return this.toAuthTokens(pair.accessToken, pair.refreshToken);
  }

  private toAuthTokens(accessToken: string, refreshToken: string): AuthTokensDto {
    return { accessToken, refreshToken, tokenType: 'Bearer' };
  }

  private toChallenge(issued: IssuedOtp): OtpChallengeResponseDto {
    return {
      target: issued.otp.target,
      purpose: issued.otp.purpose,
      expiresAt: issued.otp.expiresAt,
      ...(issued.devCode ? { devCode: issued.devCode } : {}),
    };
  }

  private principal(user: UserModel): AuthUser {
    return { id: user.id, role: user.role, phone: user.phone };
  }

  private channelOf(target: string, user: UserModel): 'phone' | 'email' {
    if (target === user.phone) return 'phone';
    if (target === user.email) return 'email';
    throw new AppException(ErrorCode.AUTH_INVALID_OTP, 'Verification failed.', HttpStatus.BAD_REQUEST);
  }

  private normalizeTarget(value: string): string {
    const trimmed = value.trim();
    if (isBangladeshPhone(trimmed)) return normalizePhone(trimmed);
    if (isEmailLike(trimmed)) return trimmed.toLowerCase();
    throw this.validation('target', 'target must be a +880 mobile number or a valid email address.');
  }

  private normalizeIdentifier(value: string): string {
    const trimmed = value.trim();
    return trimmed.includes('@') ? trimmed.toLowerCase() : normalizePhone(trimmed);
  }

  private async requireUser(userId: string): Promise<UserModel> {
    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw new AppException(ErrorCode.COMMON_NOT_FOUND, 'User not found.', HttpStatus.NOT_FOUND);
    }
    this.assertActive(user);
    return user;
  }

  private assertActive(user: UserModel): void {
    if (!user.isActive) {
      throw new AppException(
        ErrorCode.AUTH_ACCOUNT_INACTIVE,
        'This account is disabled. Contact support.',
        HttpStatus.FORBIDDEN,
      );
    }
  }

  private invalidCredentials(): AppException {
    return new AppException(
      ErrorCode.AUTH_INVALID_CREDENTIALS,
      'Phone/email or password is incorrect.',
      HttpStatus.UNAUTHORIZED,
    );
  }

  private conflict(message: string): AppException {
    return new AppException(ErrorCode.COMMON_CONFLICT, message, HttpStatus.CONFLICT);
  }

  private validation(field: string, message: string): AppException {
    return new AppException(ErrorCode.VALIDATION_ERROR, 'Validation failed', HttpStatus.BAD_REQUEST, [
      { field, constraints: [message] },
    ]);
  }
}

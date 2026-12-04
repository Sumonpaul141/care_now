import type { OtpPurpose } from '@prisma/client';
import type { UserResponseDto } from './user.response.dto';

export interface AuthTokensDto {
  accessToken: string;
  refreshToken: string;
  tokenType: 'Bearer';
}

export interface AuthResponseDto {
  user: UserResponseDto;
  tokens: AuthTokensDto;
}

export interface OtpChallengeResponseDto {
  target: string;
  purpose: OtpPurpose;
  expiresAt: Date;
  /** Present only outside production until SMS/email delivery is wired. */
  devCode?: string;
}

export interface PasswordResetIssuedDto {
  resetToken: string;
  expiresAt: Date;
}

export interface VerifyOtpResponseDto {
  user?: UserResponseDto;
  tokens?: AuthTokensDto;
  passwordReset?: PasswordResetIssuedDto;
}

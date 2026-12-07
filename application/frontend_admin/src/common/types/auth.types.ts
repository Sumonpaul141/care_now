export type UserRole =
  | 'PUBLIC'
  | 'DOCTOR'
  | 'HOSPITAL_STAFF'
  | 'HOSPITAL_ADMIN'
  | 'PLATFORM_ADMIN';

export type OtpPurpose = 'REGISTER' | 'LOGIN' | 'PASSWORD_RESET' | 'CONTACT_CHANGE';

export interface AuthUser {
  id: string;
  role: UserRole;
  fullName: string;
  phone: string;
  email: string | null;
  phoneVerified: boolean;
  emailVerified: boolean;
  preferredLocale: string;
  createdAt: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  tokenType: 'Bearer';
}

export interface AuthSession {
  user: AuthUser;
  tokens: AuthTokens;
}

export interface OtpChallenge {
  target: string;
  purpose: OtpPurpose;
  expiresAt: string;
  /** Present only outside production until SMS/email delivery is wired. */
  devCode?: string;
}

export interface PasswordResetIssued {
  resetToken: string;
  expiresAt: string;
}

export interface VerifyOtpResult {
  user?: AuthUser;
  tokens?: AuthTokens;
  passwordReset?: PasswordResetIssued;
}

export interface LoginPayload {
  identifier: string;
  password: string;
}

export interface RegisterPayload {
  fullName: string;
  phone: string;
  email?: string;
  password?: string;
  preferredLocale?: string;
}

export interface RequestOtpPayload {
  target: string;
  purpose: OtpPurpose;
}

export interface VerifyOtpPayload {
  target: string;
  purpose: OtpPurpose;
  code: string;
}

export interface ResetPasswordPayload {
  resetToken: string;
  newPassword: string;
}

export interface UpdateProfilePayload {
  fullName?: string;
  preferredLocale?: string;
}

export interface RequestContactChangePayload {
  phone?: string;
  email?: string;
}

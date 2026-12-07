import { apiRequest } from '@/common/api/api-client';
import { endpoints } from '@/common/api/endpoints';
import type {
  AuthSession,
  AuthTokens,
  AuthUser,
  LoginPayload,
  OtpChallenge,
  RegisterPayload,
  RequestContactChangePayload,
  RequestOtpPayload,
  ResetPasswordPayload,
  UpdateProfilePayload,
  VerifyOtpPayload,
  VerifyOtpResult,
} from '@/common/types/auth.types';

export async function registerAccount(payload: RegisterPayload): Promise<OtpChallenge> {
  const { data } = await apiRequest<OtpChallenge>(endpoints.auth.register, {
    method: 'POST',
    body: payload,
    skipAuth: true,
  });
  return data;
}

export async function requestOtpCode(payload: RequestOtpPayload): Promise<OtpChallenge> {
  const { data } = await apiRequest<OtpChallenge>(endpoints.auth.requestOtp, {
    method: 'POST',
    body: payload,
    skipAuth: true,
  });
  return data;
}

export async function verifyOtpCode(payload: VerifyOtpPayload): Promise<VerifyOtpResult> {
  const { data } = await apiRequest<VerifyOtpResult>(endpoints.auth.verifyOtp, {
    method: 'POST',
    body: payload,
    skipAuth: true,
  });
  return data;
}

export async function loginWithPassword(payload: LoginPayload): Promise<AuthSession> {
  const { data } = await apiRequest<AuthSession>(endpoints.auth.login, {
    method: 'POST',
    body: payload,
    skipAuth: true,
  });
  return data;
}

export async function revokeSession(refreshToken: string): Promise<void> {
  await apiRequest<{ loggedOut: true }>(endpoints.auth.logout, {
    method: 'POST',
    body: { refreshToken },
    skipAuth: true,
  });
}

export async function resetPassword(payload: ResetPasswordPayload): Promise<void> {
  await apiRequest<{ reset: true }>(endpoints.auth.resetPassword, {
    method: 'POST',
    body: payload,
    skipAuth: true,
  });
}

export async function getProfile(): Promise<AuthUser> {
  const { data } = await apiRequest<AuthUser>(endpoints.auth.me);
  return data;
}

export async function updateProfile(payload: UpdateProfilePayload): Promise<AuthUser> {
  const { data } = await apiRequest<AuthUser>(endpoints.auth.me, {
    method: 'PATCH',
    body: payload,
  });
  return data;
}

export async function requestContactChange(
  payload: RequestContactChangePayload,
): Promise<OtpChallenge> {
  const { data } = await apiRequest<OtpChallenge>(endpoints.auth.contactChange, {
    method: 'POST',
    body: payload,
  });
  return data;
}

/** Exported for the session provider, which rotates tokens outside the hook layer. */
export type { AuthTokens };

import type { OtpChallenge, PasswordResetIssued } from '@/common/types/auth.types';

const OTP_CHALLENGE_KEY = 'carenow.auth.otp-challenge';
const PASSWORD_RESET_KEY = 'carenow.auth.password-reset';

export function writeOtpChallenge(challenge: OtpChallenge): void {
  if (typeof window === 'undefined') return;
  window.sessionStorage.setItem(OTP_CHALLENGE_KEY, JSON.stringify(challenge));
}

export function readOtpChallenge(): OtpChallenge | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(OTP_CHALLENGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as OtpChallenge;
  } catch {
    return null;
  }
}

export function clearOtpChallenge(): void {
  if (typeof window === 'undefined') return;
  window.sessionStorage.removeItem(OTP_CHALLENGE_KEY);
}

export function writePasswordReset(reset: PasswordResetIssued): void {
  if (typeof window === 'undefined') return;
  window.sessionStorage.setItem(PASSWORD_RESET_KEY, JSON.stringify(reset));
}

export function readPasswordReset(): PasswordResetIssued | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(PASSWORD_RESET_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PasswordResetIssued;
    if (typeof parsed.resetToken !== 'string' || typeof parsed.expiresAt !== 'string') return null;
    return parsed;
  } catch {
    return null;
  }
}

export function clearPasswordReset(): void {
  if (typeof window === 'undefined') return;
  window.sessionStorage.removeItem(PASSWORD_RESET_KEY);
}

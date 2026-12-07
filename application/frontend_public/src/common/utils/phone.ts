import { BANGLADESH_PHONE_PATTERN } from '@/common/constants/app.constants';

/** Converts common Bangladesh formats (01…, 8801…, +880 1…) to `+8801…`. */
export function normalizeBdPhone(input: string): string {
  const compact = input.replace(/[\s()-]/g, '');
  if (compact.startsWith('+880')) return compact;
  if (compact.startsWith('880')) return `+${compact}`;
  if (compact.startsWith('01')) return `+88${compact}`;
  return compact;
}

export function isValidBdPhone(input: string): boolean {
  return BANGLADESH_PHONE_PATTERN.test(normalizeBdPhone(input));
}

export function isEmail(input: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.trim());
}

/**
 * Login accepts either a phone number or an email. Emails are lower-cased and
 * phone numbers are converted to the canonical +880 form.
 */
export function normalizeIdentifier(input: string): string {
  const trimmed = input.trim();
  if (trimmed.includes('@')) return trimmed.toLowerCase();
  return normalizeBdPhone(trimmed);
}

/** OTP targets may be either a phone number or an email address. */
export function normalizeOtpTarget(input: string): string {
  return normalizeIdentifier(input);
}

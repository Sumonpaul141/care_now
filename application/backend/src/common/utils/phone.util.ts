import { BANGLADESH_PHONE_PATTERN } from '../../common/constants/app.constants';

export function normalizePhone(value: string): string {
  return value.replace(/[\s-]/g, '').trim();
}

export function isBangladeshPhone(value: string): boolean {
  return BANGLADESH_PHONE_PATTERN.test(value);
}

export function isEmailLike(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

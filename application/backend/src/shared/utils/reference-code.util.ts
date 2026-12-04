import { randomBytes } from 'node:crypto';

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no ambiguous chars

/** Generates a short, human-friendly, uppercase reference code. */
export function generateReferenceCode(prefix = 'CN'): string {
  const bytes = randomBytes(5);
  let code = '';
  for (let i = 0; i < bytes.length; i++) {
    code += ALPHABET[bytes[i] % ALPHABET.length];
  }
  return `${prefix}-${code}`;
}

import type { OtpPurpose } from '@prisma/client';

export interface OtpModel {
  id: string;
  userId: string | null;
  target: string;
  purpose: OtpPurpose;
  codeHash: string;
  expiresAt: Date;
  attempts: number;
  consumedAt: Date | null;
  createdAt: Date;
}

export interface CreateOtpInput {
  userId: string | null;
  target: string;
  purpose: OtpPurpose;
  codeHash: string;
  expiresAt: Date;
}

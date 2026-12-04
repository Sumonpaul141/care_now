import type { OtpVerification } from '@prisma/client';
import type { OtpModel } from '../models/otp.model';

export function toOtpModel(record: OtpVerification): OtpModel {
  return {
    id: record.id,
    userId: record.userId,
    target: record.target,
    purpose: record.purpose,
    codeHash: record.codeHash,
    expiresAt: record.expiresAt,
    attempts: record.attempts,
    consumedAt: record.consumedAt,
    createdAt: record.createdAt,
  };
}

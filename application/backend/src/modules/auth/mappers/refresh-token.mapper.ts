import type { RefreshToken } from '@prisma/client';
import type { RefreshTokenModel } from '../models/refresh-token.model';

export function toRefreshTokenModel(record: RefreshToken): RefreshTokenModel {
  return {
    id: record.id,
    userId: record.userId,
    tokenHash: record.tokenHash,
    expiresAt: record.expiresAt,
    revokedAt: record.revokedAt,
    replacedById: record.replacedById,
    userAgent: record.userAgent,
    ipAddress: record.ipAddress,
    createdAt: record.createdAt,
  };
}

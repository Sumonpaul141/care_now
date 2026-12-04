import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../shared/database/prisma.service';
import type { DbClient } from '../../../shared/database/database.types';
import { toRefreshTokenModel } from '../mappers/refresh-token.mapper';
import type {
  CreateRefreshTokenInput,
  RefreshTokenModel,
} from '../models/refresh-token.model';

@Injectable()
export class RefreshTokenRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(
    input: CreateRefreshTokenInput,
    db: DbClient = this.prisma,
  ): Promise<RefreshTokenModel> {
    const record = await db.refreshToken.create({ data: input });
    return toRefreshTokenModel(record);
  }

  async findByHash(tokenHash: string, db: DbClient = this.prisma): Promise<RefreshTokenModel | null> {
    const record = await db.refreshToken.findUnique({ where: { tokenHash } });
    return record ? toRefreshTokenModel(record) : null;
  }

  /** Returns false when another request already rotated this token. */
  async revokeIfActive(
    id: string,
    replacedById: string | null,
    at: Date,
    db: DbClient = this.prisma,
  ): Promise<boolean> {
    const result = await db.refreshToken.updateMany({
      where: { id, revokedAt: null },
      data: { revokedAt: at, replacedById },
    });
    return result.count > 0;
  }

  async revokeAllForUser(userId: string, at: Date, db: DbClient = this.prisma): Promise<number> {
    const result = await db.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: at },
    });
    return result.count;
  }
}

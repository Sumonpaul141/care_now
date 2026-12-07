import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../../shared/database/prisma.service';
import type { DbClient } from '../../../shared/database/database.types';
import { toAdminUserModel } from '../mappers/admin-user.mapper';
import type {
  AdminUserModel,
  CreateAuditLogInput,
  ListAdminUsersQuery,
} from '../models/admin-user.model';

@Injectable()
export class AdminUserRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findById(
    id: string,
    db: DbClient = this.prisma,
  ): Promise<AdminUserModel | null> {
    const record = await db.user.findUnique({ where: { id } });
    return record ? toAdminUserModel(record) : null;
  }

  async list(
    query: ListAdminUsersQuery,
  ): Promise<{ items: AdminUserModel[]; total: number }> {
    const where: Prisma.UserWhereInput = {
      ...(query.role ? { role: query.role } : {}),
      ...(query.status ? { isActive: query.status === 'ACTIVE' } : {}),
      ...(query.search
        ? {
            OR: [
              { fullName: { contains: query.search, mode: 'insensitive' } },
              { phone: { contains: query.search, mode: 'insensitive' } },
              { email: { contains: query.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [records, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }],
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      this.prisma.user.count({ where }),
    ]);

    return { items: records.map(toAdminUserModel), total };
  }

  async setActive(
    id: string,
    isActive: boolean,
    db: DbClient = this.prisma,
  ): Promise<AdminUserModel> {
    const record = await db.user.update({ where: { id }, data: { isActive } });
    return toAdminUserModel(record);
  }

  async createAuditLog(
    input: CreateAuditLogInput,
    db: DbClient = this.prisma,
  ): Promise<void> {
    await db.auditLog.create({
      data: {
        actorId: input.actorId,
        action: input.action,
        entityType: input.entityType,
        entityId: input.entityId,
        metadata: input.metadata as Prisma.InputJsonValue,
      },
    });
  }
}

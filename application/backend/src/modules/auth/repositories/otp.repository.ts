import { Injectable } from '@nestjs/common';
import type { OtpPurpose } from '@prisma/client';
import { PrismaService } from '../../../shared/database/prisma.service';
import type { DbClient } from '../../../shared/database/database.types';
import { toOtpModel } from '../mappers/otp.mapper';
import type { CreateOtpInput, OtpModel } from '../models/otp.model';

@Injectable()
export class OtpRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(input: CreateOtpInput, db: DbClient = this.prisma): Promise<OtpModel> {
    const record = await db.otpVerification.create({
      data: {
        userId: input.userId,
        target: input.target,
        purpose: input.purpose,
        codeHash: input.codeHash,
        expiresAt: input.expiresAt,
      },
    });
    return toOtpModel(record);
  }

  countSentSince(target: string, since: Date, db: DbClient = this.prisma): Promise<number> {
    return db.otpVerification.count({
      where: { target, createdAt: { gte: since } },
    });
  }

  async findLatest(
    target: string,
    purpose: OtpPurpose,
    db: DbClient = this.prisma,
  ): Promise<OtpModel | null> {
    const record = await db.otpVerification.findFirst({
      where: { target, purpose, consumedAt: null },
      orderBy: { createdAt: 'desc' },
    });
    return record ? toOtpModel(record) : null;
  }

  async incrementAttempts(id: string, db: DbClient = this.prisma): Promise<void> {
    await db.otpVerification.update({
      where: { id },
      data: { attempts: { increment: 1 } },
    });
  }

  async consume(id: string, at: Date, db: DbClient = this.prisma): Promise<void> {
    await db.otpVerification.update({
      where: { id },
      data: { consumedAt: at },
    });
  }
}

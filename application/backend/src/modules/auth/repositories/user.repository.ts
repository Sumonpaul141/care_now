import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../../shared/database/prisma.service";
import type { DbClient } from "../../../shared/database/database.types";
import { toUserModel } from "../mappers/user.mapper";
import type {
  CreateUserInput,
  UpdateContactInput,
  UpdateProfileInput,
  UserModel,
} from "../models/user.model";

@Injectable()
export class UserRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findById(
    id: string,
    db: DbClient = this.prisma,
  ): Promise<UserModel | null> {
    const record = await db.user.findUnique({ where: { id } });
    return record ? toUserModel(record) : null;
  }

  async findByPhone(
    phone: string,
    db: DbClient = this.prisma,
  ): Promise<UserModel | null> {
    const record = await db.user.findUnique({ where: { phone } });
    return record ? toUserModel(record) : null;
  }

  async findByEmail(
    email: string,
    db: DbClient = this.prisma,
  ): Promise<UserModel | null> {
    const record = await db.user.findUnique({ where: { email } });
    return record ? toUserModel(record) : null;
  }

  findByIdentifier(
    identifier: string,
    db: DbClient = this.prisma,
  ): Promise<UserModel | null> {
    return identifier.includes("@")
      ? this.findByEmail(identifier.toLowerCase(), db)
      : this.findByPhone(identifier, db);
  }

  async isPhoneTaken(phone: string, excludeUserId?: string): Promise<boolean> {
    const record = await this.prisma.user.findFirst({
      where: {
        phone,
        ...(excludeUserId ? { id: { not: excludeUserId } } : {}),
      },
      select: { id: true },
    });
    return record !== null;
  }

  async isVerifiedDoctor(userId: string): Promise<boolean> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        role: true,
        doctorProfile: { select: { status: true } },
      },
    });
    return user?.role === "DOCTOR" && user.doctorProfile?.status === "VERIFIED";
  }

  async isContactVerified(userId: string): Promise<boolean> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { phoneVerifiedAt: true },
    });
    return !!user?.phoneVerifiedAt;
  }

  async isEmailTaken(email: string, excludeUserId?: string): Promise<boolean> {
    const record = await this.prisma.user.findFirst({
      where: {
        email: email.toLowerCase(),
        ...(excludeUserId ? { id: { not: excludeUserId } } : {}),
      },
      select: { id: true },
    });
    return record !== null;
  }

  async create(
    input: CreateUserInput,
    db: DbClient = this.prisma,
  ): Promise<UserModel> {
    const record = await db.user.create({
      data: {
        fullName: input.fullName,
        phone: input.phone,
        email: input.email?.toLowerCase() ?? null,
        passwordHash: input.passwordHash,
        preferredLocale: input.preferredLocale,
      },
    });
    return toUserModel(record);
  }

  async updateProfile(
    id: string,
    input: UpdateProfileInput,
    db: DbClient = this.prisma,
  ): Promise<UserModel> {
    const record = await db.user.update({
      where: { id },
      data: {
        ...(input.fullName !== undefined ? { fullName: input.fullName } : {}),
        ...(input.preferredLocale !== undefined
          ? { preferredLocale: input.preferredLocale }
          : {}),
      },
    });
    return toUserModel(record);
  }

  async updateContact(
    id: string,
    input: UpdateContactInput,
    db: DbClient = this.prisma,
  ): Promise<UserModel> {
    const record = await db.user.update({
      where: { id },
      data: {
        ...(input.phone !== undefined ? { phone: input.phone } : {}),
        ...(input.email !== undefined
          ? { email: input.email?.toLowerCase() ?? null }
          : {}),
        ...(input.phoneVerifiedAt !== undefined
          ? { phoneVerifiedAt: input.phoneVerifiedAt }
          : {}),
        ...(input.emailVerifiedAt !== undefined
          ? { emailVerifiedAt: input.emailVerifiedAt }
          : {}),
      },
    });
    return toUserModel(record);
  }

  async markVerified(
    id: string,
    channel: "phone" | "email",
    at: Date,
    db: DbClient = this.prisma,
  ): Promise<UserModel> {
    const record = await db.user.update({
      where: { id },
      data:
        channel === "phone" ? { phoneVerifiedAt: at } : { emailVerifiedAt: at },
    });
    return toUserModel(record);
  }

  async updateLastLogin(
    id: string,
    at: Date,
    db: DbClient = this.prisma,
  ): Promise<UserModel> {
    const record = await db.user.update({
      where: { id },
      data: { lastLoginAt: at },
    });
    return toUserModel(record);
  }

  async updatePassword(
    id: string,
    passwordHash: string,
    db: DbClient = this.prisma,
  ): Promise<void> {
    await db.user.update({ where: { id }, data: { passwordHash } });
  }
}

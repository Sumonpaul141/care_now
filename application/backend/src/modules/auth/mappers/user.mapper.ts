import type { User } from '@prisma/client';
import type { UserResponseDto } from '../dtos/response/user.response.dto';
import type { UserModel } from '../models/user.model';

export function toUserModel(record: User): UserModel {
  return {
    id: record.id,
    role: record.role,
    fullName: record.fullName,
    phone: record.phone,
    email: record.email,
    passwordHash: record.passwordHash,
    phoneVerifiedAt: record.phoneVerifiedAt,
    emailVerifiedAt: record.emailVerifiedAt,
    preferredLocale: record.preferredLocale,
    isActive: record.isActive,
    lastLoginAt: record.lastLoginAt,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
}

export function toUserResponseDto(model: UserModel): UserResponseDto {
  return {
    id: model.id,
    role: model.role,
    fullName: model.fullName,
    phone: model.phone,
    email: model.email,
    phoneVerified: model.phoneVerifiedAt !== null,
    emailVerified: model.emailVerifiedAt !== null,
    preferredLocale: model.preferredLocale,
    createdAt: model.createdAt,
  };
}

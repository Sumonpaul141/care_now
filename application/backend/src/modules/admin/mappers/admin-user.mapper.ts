import type { User } from '@prisma/client';
import type { AdminUserResponseDto } from '../dtos/response/admin-user.response.dto';
import type { AdminUserModel } from '../models/admin-user.model';

export function toAdminUserModel(record: User): AdminUserModel {
  return {
    id: record.id,
    fullName: record.fullName,
    phone: record.phone,
    email: record.email,
    role: record.role,
    isActive: record.isActive,
    phoneVerifiedAt: record.phoneVerifiedAt,
    emailVerifiedAt: record.emailVerifiedAt,
    lastLoginAt: record.lastLoginAt,
    createdAt: record.createdAt,
  };
}

export function toAdminUserResponseDto(model: AdminUserModel): AdminUserResponseDto {
  return {
    id: model.id,
    fullName: model.fullName,
    phone: model.phone,
    email: model.email,
    role: model.role,
    isActive: model.isActive,
    phoneVerified: model.phoneVerifiedAt !== null,
    emailVerified: model.emailVerifiedAt !== null,
    lastLoginAt: model.lastLoginAt,
    createdAt: model.createdAt,
  };
}

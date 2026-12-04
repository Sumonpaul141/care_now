import type { UserRole } from '@prisma/client';

export interface UserModel {
  id: string;
  role: UserRole;
  fullName: string;
  phone: string;
  email: string | null;
  passwordHash: string | null;
  phoneVerifiedAt: Date | null;
  emailVerifiedAt: Date | null;
  preferredLocale: string;
  isActive: boolean;
  lastLoginAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateUserInput {
  fullName: string;
  phone: string;
  email: string | null;
  passwordHash: string | null;
  preferredLocale: string;
}

export interface UpdateProfileInput {
  fullName?: string;
  preferredLocale?: string;
}

export interface UpdateContactInput {
  phone?: string;
  email?: string | null;
  phoneVerifiedAt?: Date;
  emailVerifiedAt?: Date;
}

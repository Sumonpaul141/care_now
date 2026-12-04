import type { UserRole } from '@prisma/client';

export interface UserResponseDto {
  id: string;
  role: UserRole;
  fullName: string;
  phone: string;
  email: string | null;
  phoneVerified: boolean;
  emailVerified: boolean;
  preferredLocale: string;
  createdAt: Date;
}

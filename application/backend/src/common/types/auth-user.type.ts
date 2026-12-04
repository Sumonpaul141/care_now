import type { UserRole } from '@prisma/client';

/** Authenticated request principal attached by `JwtAuthGuard`. */
export interface AuthUser {
  id: string;
  role: UserRole;
  phone: string;
}

import type { UserRole } from '@prisma/client';
import type { AdminUserStatusFilter } from '../dtos/request/list-admin-users.query.dto';

export interface AdminUserModel {
  id: string;
  fullName: string;
  phone: string;
  email: string | null;
  role: UserRole;
  isActive: boolean;
  phoneVerifiedAt: Date | null;
  emailVerifiedAt: Date | null;
  lastLoginAt: Date | null;
  createdAt: Date;
}

export interface ListAdminUsersQuery {
  page: number;
  limit: number;
  role?: UserRole;
  status?: AdminUserStatusFilter;
  search?: string;
}

export interface CreateAuditLogInput {
  actorId: string;
  action: string;
  entityType: string;
  entityId: string;
  metadata: Record<string, unknown>;
}

import type { PaginationMeta } from '@/common/types/api-response.types';
import type { UserRole } from '@/common/types/auth.types';
import type {
  CareUnitType,
  HospitalDto,
  HospitalStatus,
  HospitalType,
} from '@/common/types/hospital.types';

export type AdminUserStatus = 'ACTIVE' | 'SUSPENDED';
export type AdminUserStatusDecision = 'SUSPEND' | 'REACTIVATE';

export interface AdminUserDto {
  id: string;
  fullName: string;
  phone: string;
  email: string | null;
  role: UserRole;
  isActive: boolean;
  phoneVerified: boolean;
  emailVerified: boolean;
  lastLoginAt: string | null;
  createdAt: string;
}

export interface AdminUserListQuery {
  page?: number;
  limit?: number;
  role?: UserRole;
  status?: AdminUserStatus;
  search?: string;
}

export interface AdminUserListResult {
  items: AdminUserDto[];
  meta: PaginationMeta;
}

export interface UpdateUserStatusPayload {
  decision: AdminUserStatusDecision;
  reason?: string;
}

export type HospitalReviewDecision = 'APPROVE' | 'REJECT' | 'SUSPEND';

export interface ReviewHospitalPayload {
  decision: HospitalReviewDecision;
  reason?: string;
}

/** Hospital row as returned by the platform-admin list endpoint. */
export interface AdminHospitalDto extends HospitalDto {
  careUnitTypes: CareUnitType[];
  lastAvailabilityUpdateAt: string | null;
}

export interface AdminHospitalListQuery {
  page?: number;
  limit?: number;
  status?: HospitalStatus;
  type?: HospitalType;
  city?: string;
  search?: string;
}

export interface AdminHospitalListResult {
  items: AdminHospitalDto[];
  meta: PaginationMeta;
}

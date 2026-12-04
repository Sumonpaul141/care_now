import type { HospitalStaffRole } from '@prisma/client';

export interface StaffResponseDto {
  id: string;
  hospitalId: string;
  userId: string;
  role: HospitalStaffRole;
  isActive: boolean;
  fullName: string;
  phone: string;
  email: string | null;
  phoneVerified: boolean;
  userActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

import type { HospitalStaffRole, UserRole } from '@prisma/client';
import type { HospitalModel } from './hospital.model';

export interface StaffUserModel {
  id: string;
  role: UserRole;
  fullName: string;
  phone: string;
  email: string | null;
  phoneVerifiedAt: Date | null;
  emailVerifiedAt: Date | null;
  isActive: boolean;
}

export interface HospitalStaffModel {
  id: string;
  hospitalId: string;
  userId: string;
  role: HospitalStaffRole;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  user: StaffUserModel;
}

export interface HospitalStaffWithHospitalModel extends HospitalStaffModel {
  hospital: HospitalModel;
}

export interface CreateStaffUserInput {
  role: UserRole;
  fullName: string;
  phone: string;
  email: string | null;
  preferredLocale: string;
}

export interface CreateHospitalStaffInput {
  hospitalId: string;
  userId: string;
  role: HospitalStaffRole;
}

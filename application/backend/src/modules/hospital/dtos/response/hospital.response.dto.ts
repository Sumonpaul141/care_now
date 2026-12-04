import type { HospitalStatus, HospitalType } from '@prisma/client';

export interface HospitalResponseDto {
  id: string;
  name: string;
  type: HospitalType;
  registrationNumber: string;
  address: string;
  city: string;
  district: string;
  division: string;
  latitude: number | null;
  longitude: number | null;
  phone: string;
  emergencyPhone: string;
  email: string | null;
  supportingDocuments: string[] | null;
  status: HospitalStatus;
  allowQueuing: boolean;
  rejectionReason: string | null;
  profileReviewRequired: boolean;
  isActive: boolean;
  reviewedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

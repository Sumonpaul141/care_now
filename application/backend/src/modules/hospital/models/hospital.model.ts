import type { HospitalStatus, HospitalType } from '@prisma/client';

export interface HospitalModel {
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
  reviewedById: string | null;
  reviewedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateHospitalInput {
  name: string;
  type: HospitalModel['type'];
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
  allowQueuing: boolean;
}

export interface UpdateHospitalInput {
  name?: string;
  type?: HospitalModel['type'];
  registrationNumber?: string;
  address?: string;
  city?: string;
  district?: string;
  division?: string;
  latitude?: number | null;
  longitude?: number | null;
  phone?: string;
  emergencyPhone?: string;
  email?: string | null;
  supportingDocuments?: string[] | null;
  allowQueuing?: boolean;
  status?: HospitalModel['status'];
  rejectionReason?: string | null;
  profileReviewRequired?: boolean;
  reviewedById?: string | null;
  reviewedAt?: Date | null;
}

export interface ListHospitalsQuery {
  page: number;
  limit: number;
  status?: HospitalModel['status'];
  search?: string;
  city?: string;
  reviewRequired?: boolean;
}

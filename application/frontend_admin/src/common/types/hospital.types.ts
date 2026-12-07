import type { OtpPurpose } from '@/common/types/auth.types';

export type HospitalType = 'GOVERNMENT' | 'PRIVATE' | 'SEMI_GOVERNMENT' | 'CHARITY';
export type HospitalStatus = 'PENDING' | 'VERIFIED' | 'REJECTED' | 'SUSPENDED';
export type HospitalStaffRole = 'ADMIN' | 'COORDINATOR';
export type CareUnitType = 'ICU' | 'CCU' | 'NICU' | 'PICU';
export type AvailabilityStatus = 'AVAILABLE' | 'LIMITED' | 'FULL' | 'CLOSED';

export const HOSPITAL_TYPES: HospitalType[] = [
  'GOVERNMENT',
  'PRIVATE',
  'SEMI_GOVERNMENT',
  'CHARITY',
];

export const CARE_UNIT_TYPES: CareUnitType[] = ['ICU', 'CCU', 'NICU', 'PICU'];

export const HOSPITAL_STAFF_ROLES: HospitalStaffRole[] = ['ADMIN', 'COORDINATOR'];

export interface HospitalDto {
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
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface HospitalStaffDto {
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
  createdAt: string;
  updatedAt: string;
}

export interface StaffOtpDto {
  target: string;
  purpose: OtpPurpose;
  expiresAt: string;
  devCode?: string;
}

export interface CreatedHospitalStaffDto {
  staff: HospitalStaffDto;
  otp?: StaffOtpDto;
}

export interface CareUnitFacilityDto {
  facilityId: string;
  code: string;
  name: string;
  category: string;
  quantity: number | null;
}

export interface CareUnitDto {
  id: string;
  hospitalId: string;
  name: string;
  type: CareUnitType;
  floorBlock: string | null;
  totalBeds: number;
  availableBeds: number;
  effectiveAvailableBeds: number;
  activeHolds: number;
  pricePerDayMinor: number;
  status: AvailabilityStatus;
  suggestedStatus: AvailabilityStatus;
  notes: string | null;
  isActive: boolean;
  isStale: boolean;
  lastAvailabilityUpdateAt: string;
  facilities: CareUnitFacilityDto[];
  createdAt: string;
  updatedAt: string;
}

export interface FacilityDto {
  id: string;
  code: string;
  name: string;
  category: string;
  applicableUnitTypes: CareUnitType[];
  createdAt: string;
  updatedAt: string;
}

export interface AvailabilityLogDto {
  id: string;
  careUnitId: string;
  changedById: string | null;
  changedByName: string | null;
  oldAvailableBeds: number;
  newAvailableBeds: number;
  oldStatus: AvailabilityStatus;
  newStatus: AvailabilityStatus;
  note: string | null;
  createdAt: string;
}

export interface AvailabilityUpdateDto {
  careUnit: CareUnitDto;
  change: AvailabilityLogDto;
}

export interface RegisterHospitalPayload {
  name: string;
  type: HospitalType;
  registrationNumber: string;
  address: string;
  city: string;
  district: string;
  division: string;
  latitude?: number;
  longitude?: number;
  phone: string;
  emergencyPhone: string;
  email?: string;
  supportingDocuments?: string[];
  allowQueuing?: boolean;
}

export interface UpdateHospitalPayload {
  name?: string;
  type?: HospitalType;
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
}

export interface CreateStaffPayload {
  fullName: string;
  phone: string;
  email?: string;
  role: HospitalStaffRole;
  preferredLocale?: 'en' | 'bn';
}

export interface UpdateStaffPayload {
  role?: HospitalStaffRole;
  isActive?: boolean;
}

export interface CareUnitFacilityInput {
  facilityId: string;
  quantity?: number;
}

export interface CreateCareUnitPayload {
  name: string;
  type: CareUnitType;
  floorBlock?: string;
  totalBeds: number;
  availableBeds: number;
  pricePerDayMinor: number;
  notes?: string;
  facilities?: CareUnitFacilityInput[];
}

export interface UpdateCareUnitPayload {
  name?: string;
  type?: CareUnitType;
  floorBlock?: string | null;
  totalBeds?: number;
  availableBeds?: number;
  pricePerDayMinor?: number;
  notes?: string | null;
}

export interface UpdateAvailabilityPayload {
  availableBeds?: number;
  delta?: number;
  status?: AvailabilityStatus;
  note?: string;
}

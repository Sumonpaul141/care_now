import type { AvailabilityStatus, CareUnitType, HospitalType } from '@prisma/client';

export interface SearchFacilityDto {
  id: string;
  code: string;
  name: string;
  category: string;
  quantity: number | null;
}

export interface SearchHospitalDto {
  id: string;
  name: string;
  type: HospitalType;
  address: string;
  city: string;
  district: string;
  division: string;
  latitude: number | null;
  longitude: number | null;
  phone: string;
  emergencyPhone: string;
  email: string | null;
}

export interface CareUnitSearchItemDto {
  id: string;
  name: string;
  type: CareUnitType;
  effectiveAvailableBeds: number;
  totalBeds: number;
  status: AvailabilityStatus;
  pricePerDayMinor: number;
  distanceKm: number | null;
  facilities: SearchFacilityDto[];
  hospital: SearchHospitalDto;
  lastAvailabilityUpdateAt: Date;
  isStale: boolean;
}

export interface CareUnitSearchDetailDto extends CareUnitSearchItemDto {
  availableBeds: number;
  activeHolds: number;
  floorBlock: string | null;
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
}

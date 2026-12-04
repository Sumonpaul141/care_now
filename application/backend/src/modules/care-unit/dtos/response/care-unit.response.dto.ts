import type { AvailabilityStatus, CareUnitType } from '@prisma/client';

export interface CareUnitFacilityResponseDto {
  facilityId: string;
  code: string;
  name: string;
  category: string;
  quantity: number | null;
}

export interface CareUnitResponseDto {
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
  lastAvailabilityUpdateAt: Date;
  facilities: CareUnitFacilityResponseDto[];
  createdAt: Date;
  updatedAt: Date;
}

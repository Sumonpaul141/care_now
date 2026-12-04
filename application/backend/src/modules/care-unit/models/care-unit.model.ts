import type { AvailabilityStatus, CareUnitType } from '@prisma/client';

export interface CareUnitModel {
  id: string;
  hospitalId: string;
  name: string;
  type: CareUnitType;
  floorBlock: string | null;
  totalBeds: number;
  availableBeds: number;
  pricePerDayMinor: number;
  status: AvailabilityStatus;
  notes: string | null;
  isActive: boolean;
  lastAvailabilityUpdateAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateCareUnitInput {
  hospitalId: string;
  name: string;
  type: CareUnitType;
  floorBlock: string | null;
  totalBeds: number;
  availableBeds: number;
  pricePerDayMinor: number;
  status: AvailabilityStatus;
  notes: string | null;
}

export interface UpdateCareUnitInput {
  name?: string;
  type?: CareUnitType;
  floorBlock?: string | null;
  totalBeds?: number;
  availableBeds?: number;
  pricePerDayMinor?: number;
  status?: AvailabilityStatus;
  notes?: string | null;
  isActive?: boolean;
  lastAvailabilityUpdateAt?: Date;
}

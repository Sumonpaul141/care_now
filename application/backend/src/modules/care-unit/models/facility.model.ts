import type { CareUnitType } from '@prisma/client';

export interface FacilityModel {
  id: string;
  code: string;
  name: string;
  category: string;
  applicableUnitTypes: CareUnitType[];
  createdAt: Date;
  updatedAt: Date;
}

export interface CareUnitFacilityModel {
  id: string;
  careUnitId: string;
  facilityId: string;
  quantity: number | null;
  facility: FacilityModel;
}

export interface FacilityInput {
  facilityId: string;
  quantity: number | null;
}

export interface CreateFacilityInput {
  code: string;
  name: string;
  category: string;
  applicableUnitTypes: CareUnitType[];
}

export interface UpdateFacilityInput {
  code?: string;
  name?: string;
  category?: string;
  applicableUnitTypes?: CareUnitType[];
}

export interface ListFacilitiesQuery {
  page: number;
  limit: number;
  unitType?: CareUnitType;
  category?: string;
  search?: string;
}

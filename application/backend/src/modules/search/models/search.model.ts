import type {
  AvailabilityStatus,
  CareUnitType,
  HospitalType,
} from '@prisma/client';

export type SearchSort = 'distance' | 'availability' | 'updated';
export type FacilityMatchMode = 'all' | 'any';
export type SearchAvailability = Extract<
  AvailabilityStatus,
  'AVAILABLE' | 'LIMITED' | 'FULL'
>;

export interface SearchQueryModel {
  page: number;
  limit: number;
  unitType?: CareUnitType;
  city?: string;
  district?: string;
  search?: string;
  latitude?: number;
  longitude?: number;
  radiusKm?: number;
  facilityIds: string[];
  facilityMode: FacilityMatchMode;
  availability?: SearchAvailability;
  priceMinMinor?: number;
  priceMaxMinor?: number;
  hospitalType?: HospitalType;
  includeFull: boolean;
  sort?: SearchSort;
}

export interface SearchHospitalModel {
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

export interface SearchFacilityModel {
  id: string;
  code: string;
  name: string;
  category: string;
  quantity: number | null;
}

export interface SearchCareUnitModel {
  id: string;
  name: string;
  type: CareUnitType;
  floorBlock: string | null;
  totalBeds: number;
  availableBeds: number;
  pricePerDayMinor: number;
  status: AvailabilityStatus;
  notes: string | null;
  lastAvailabilityUpdateAt: Date;
  createdAt: Date;
  updatedAt: Date;
  hospital: SearchHospitalModel;
  facilities: SearchFacilityModel[];
  activeHolds: number;
}

export interface SearchCareUnitComputed extends SearchCareUnitModel {
  effectiveAvailableBeds: number;
  effectiveStatus: AvailabilityStatus;
  distanceKm: number | null;
  isStale: boolean;
}

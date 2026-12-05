import type { PaginationMeta } from '@/common/types/api-response.types';
import type {
  AvailabilityStatus,
  CareUnitType,
  HospitalType,
} from '@/common/types/hospital.types';

/** Query accepted by `GET /care-units` (FR-SR-01..FR-SR-07, FR-SR-10). */
export interface SearchQuery {
  page?: number;
  limit?: number;
  unitType?: CareUnitType;
  city?: string;
  district?: string;
  /** Hospital name, unit name or area text (FR-SR-10). */
  search?: string;
  lat?: number;
  lng?: number;
  /** Requires lat + lng; results beyond this radius are excluded. */
  radiusKm?: number;
  facilities?: string[];
  facilityMode?: 'all' | 'any';
  availability?: 'AVAILABLE' | 'LIMITED' | 'FULL';
  priceMinMinor?: number;
  priceMaxMinor?: number;
  hospitalType?: HospitalType;
  /** FR-SR-07: show units with no effective availability. */
  includeFull?: boolean;
  sort?: 'distance' | 'availability' | 'updated';
}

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
  /** ISO timestamp (serialized from `Date`). */
  lastAvailabilityUpdateAt: string;
  isStale: boolean;
}

export interface CareUnitSearchDetailDto extends CareUnitSearchItemDto {
  availableBeds: number;
  activeHolds: number;
  floorBlock: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SearchPageResult {
  items: CareUnitSearchItemDto[];
  meta: PaginationMeta;
}

export interface FacilityOptionDto {
  id: string;
  code: string;
  name: string;
  category: string;
  applicableUnitTypes: CareUnitType[];
}

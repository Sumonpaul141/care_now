import { apiRequest } from '@/common/api/api-client';
import { endpoints } from '@/common/api/endpoints';
import type { PaginationMeta } from '@/common/types/api-response.types';
import type {
  CareUnitSearchDetailDto,
  CareUnitSearchItemDto,
  FacilityOptionDto,
  SearchPageResult,
  SearchQuery,
} from '@/common/types/search.types';

function buildSearchParams(query: SearchQuery): string {
  const params = new URLSearchParams();
  const set = (key: string, value: unknown): void => {
    if (value === undefined || value === null || value === '') return;
    params.set(key, String(value));
  };

  set('page', query.page);
  set('limit', query.limit);
  set('unitType', query.unitType);
  set('city', query.city);
  set('district', query.district);
  set('search', query.search);
  set('lat', query.lat);
  set('lng', query.lng);
  set('radiusKm', query.radiusKm);
  if (query.facilities?.length) set('facilities', query.facilities.join(','));
  set('facilityMode', query.facilityMode);
  set('availability', query.availability);
  set('priceMinMinor', query.priceMinMinor);
  set('priceMaxMinor', query.priceMaxMinor);
  set('hospitalType', query.hospitalType);
  if (query.includeFull !== undefined) {
    set('includeFull', query.includeFull ? 'true' : 'false');
  }
  set('sort', query.sort);

  const qs = params.toString();
  return qs ? `?${qs}` : '';
}

export async function searchCareUnits(query: SearchQuery): Promise<SearchPageResult> {
  const { data, meta } = await apiRequest<CareUnitSearchDetailDto[]>(
    `${endpoints.search.careUnits}${buildSearchParams(query)}`,
  );
  return { items: data as CareUnitSearchItemDto[], meta: meta as PaginationMeta };
}

export async function getCareUnit(id: string): Promise<CareUnitSearchDetailDto> {
  const { data } = await apiRequest<CareUnitSearchDetailDto>(endpoints.search.byId(id));
  return data;
}

export async function listFacilities(): Promise<FacilityOptionDto[]> {
  const { data } = await apiRequest<FacilityOptionDto[]>(endpoints.facility.list, {
    skipAuth: true,
  });
  return data;
}

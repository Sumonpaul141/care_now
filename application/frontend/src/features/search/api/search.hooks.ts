'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { getCareUnit, listFacilities, searchCareUnits } from './search.api';
import type { SearchQuery } from '@/common/types/search.types';

export const searchKeys = {
  all: ['search'] as const,
  list: (query: SearchQuery) => ['search', 'list', query] as const,
  detail: (id: string) => ['search', 'detail', id] as const,
  facilities: ['search', 'facilities'] as const,
};

export function useSearchCareUnitsQuery(query: SearchQuery) {
  return useQuery({
    queryKey: searchKeys.list(query),
    queryFn: () => searchCareUnits(query),
    placeholderData: keepPreviousData,
  });
}

export function useCareUnitDetailQuery(id: string | undefined) {
  return useQuery({
    queryKey: searchKeys.detail(id ?? 'none'),
    queryFn: () => getCareUnit(id as string),
    enabled: Boolean(id),
  });
}

export function useFacilitiesQuery() {
  return useQuery({
    queryKey: searchKeys.facilities,
    queryFn: listFacilities,
    staleTime: 5 * 60_000,
  });
}

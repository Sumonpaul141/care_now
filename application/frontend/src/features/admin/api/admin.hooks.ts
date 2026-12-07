'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  AdminHospitalListQuery,
  AdminUserListQuery,
  ReviewHospitalPayload,
  UpdateUserStatusPayload,
} from '@/common/types/admin.types';
import {
  listAdminHospitals,
  listAdminUsers,
  listHospitalCities,
  reviewHospital,
  updateAdminUserStatus,
} from './admin.api';

export const adminKeys = {
  all: ['admin'] as const,
  hospitals: (query: AdminHospitalListQuery) =>
    ['admin', 'hospitals', query] as const,
  hospitalCities: ['admin', 'hospitals', 'cities'] as const,
  users: (query: AdminUserListQuery) => ['admin', 'users', query] as const,
};

export function useAdminHospitalsQuery(query: AdminHospitalListQuery) {
  return useQuery({
    queryKey: adminKeys.hospitals(query),
    queryFn: () => listAdminHospitals(query),
    placeholderData: (previous) => previous,
  });
}

export function useHospitalCitiesQuery() {
  return useQuery({
    queryKey: adminKeys.hospitalCities,
    queryFn: listHospitalCities,
    staleTime: 5 * 60_000,
  });
}

export function useReviewHospitalMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    meta: { silentError: true },
    mutationFn: ({ id, payload }: { id: string; payload: ReviewHospitalPayload }) =>
      reviewHospital(id, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'hospitals'] });
    },
  });
}

export function useAdminUsersQuery(query: AdminUserListQuery) {
  return useQuery({
    queryKey: adminKeys.users(query),
    queryFn: () => listAdminUsers(query),
    placeholderData: (previous) => previous,
  });
}

export function useUpdateUserStatusMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    meta: { silentError: true },
    mutationFn: ({ id, payload }: { id: string; payload: UpdateUserStatusPayload }) =>
      updateAdminUserStatus(id, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
    },
  });
}

'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  AdminHospitalListQuery,
  AdminUserListQuery,
  CreateAdminHospitalPayload,
  ReviewHospitalPayload,
  UpdateUserStatusPayload,
} from '@/common/types/admin.types';
import type { UpdateHospitalPayload } from '@/common/types/hospital.types';
import {
  createAdminHospital,
  getAdminHospital,
  listAdminHospitals,
  listAdminUsers,
  listHospitalCities,
  reviewHospital,
  updateAdminHospital,
  updateAdminUserStatus,
} from './admin.api';

export const adminKeys = {
  all: ['admin'] as const,
  hospitals: (query: AdminHospitalListQuery) =>
    ['admin', 'hospitals', query] as const,
  hospital: (id: string) => ['admin', 'hospital', id] as const,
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

export function useCreateAdminHospitalMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    meta: { silentError: true },
    mutationFn: (payload: CreateAdminHospitalPayload) => createAdminHospital(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'hospitals'] });
    },
  });
}

export function useAdminHospitalQuery(id: string) {
  return useQuery({
    queryKey: adminKeys.hospital(id),
    queryFn: () => getAdminHospital(id),
    retry: false,
    meta: { silentError: true },
  });
}

export function useUpdateAdminHospitalMutation(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    meta: { silentError: true },
    mutationFn: (payload: UpdateHospitalPayload) => updateAdminHospital(id, payload),
    onSuccess: (hospital) => {
      queryClient.setQueryData(adminKeys.hospital(id), hospital);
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

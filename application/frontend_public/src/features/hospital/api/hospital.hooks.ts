'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  CareUnitFacilityInput,
  CreateCareUnitPayload,
  CreateStaffPayload,
  RegisterHospitalPayload,
  UpdateAvailabilityPayload,
  UpdateCareUnitPayload,
  UpdateHospitalPayload,
  UpdateStaffPayload,
} from '@/common/types/hospital.types';
import {
  createCareUnit,
  createHospitalStaff,
  deactivateCareUnit,
  getCareUnit,
  getMyHospital,
  listAvailabilityLogs,
  listCareUnits,
  listFacilities,
  listHospitalStaff,
  reactivateCareUnit,
  registerHospital,
  setCareUnitFacilities,
  updateCareUnit,
  updateCareUnitAvailability,
  updateHospital,
  updateHospitalStaff,
} from './hospital.api';

export const hospitalKeys = {
  all: ['hospital'] as const,
  mine: ['hospital', 'mine'] as const,
  staff: (hospitalId: string) => ['hospital', hospitalId, 'staff'] as const,
  units: (hospitalId: string) => ['hospital', hospitalId, 'units'] as const,
  unit: (hospitalId: string, unitId: string) =>
    ['hospital', hospitalId, 'units', unitId] as const,
  logs: (unitId: string, page: number, limit: number) =>
    ['hospital', 'units', unitId, 'logs', page, limit] as const,
  facilities: (unitType: string | undefined, search: string) =>
    ['facilities', unitType ?? 'all', search] as const,
};

export function useMyHospitalQuery() {
  return useQuery({
    queryKey: hospitalKeys.mine,
    queryFn: getMyHospital,
    retry: false,
    staleTime: 30_000,
    // The shell handles "no membership" and error states itself.
    meta: { silentError: true },
  });
}

export function useRegisterHospitalMutation() {
  return useMutation({
    meta: { silentError: true },
    mutationFn: (payload: RegisterHospitalPayload) => registerHospital(payload),
  });
}

export function useUpdateHospitalMutation(hospitalId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    meta: { silentError: true },
    mutationFn: (payload: UpdateHospitalPayload) => updateHospital(hospitalId, payload),
    onSuccess: (hospital) => {
      queryClient.setQueryData(hospitalKeys.mine, hospital);
      void queryClient.invalidateQueries({ queryKey: hospitalKeys.mine });
    },
  });
}

export function useHospitalStaffQuery(hospitalId: string | undefined) {
  return useQuery({
    queryKey: hospitalKeys.staff(hospitalId ?? 'none'),
    queryFn: () => listHospitalStaff(hospitalId as string),
    enabled: Boolean(hospitalId),
  });
}

export function useCreateStaffMutation(hospitalId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    meta: { silentError: true },
    mutationFn: (payload: CreateStaffPayload) => createHospitalStaff(hospitalId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: hospitalKeys.staff(hospitalId) });
    },
  });
}

export function useUpdateStaffMutation(hospitalId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    meta: { silentError: true },
    mutationFn: ({ staffId, payload }: { staffId: string; payload: UpdateStaffPayload }) =>
      updateHospitalStaff(hospitalId, staffId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: hospitalKeys.staff(hospitalId) });
    },
  });
}

export function useCareUnitsQuery(hospitalId: string | undefined) {
  return useQuery({
    queryKey: hospitalKeys.units(hospitalId ?? 'none'),
    queryFn: () => listCareUnits(hospitalId as string),
    enabled: Boolean(hospitalId),
    refetchInterval: 30_000,
  });
}

export function useCareUnitQuery(hospitalId: string | undefined, unitId: string) {
  return useQuery({
    queryKey: hospitalKeys.unit(hospitalId ?? 'none', unitId),
    queryFn: () => getCareUnit(hospitalId as string, unitId),
    enabled: Boolean(hospitalId),
    refetchInterval: 30_000,
  });
}

export function useCreateCareUnitMutation(hospitalId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    meta: { silentError: true },
    mutationFn: (payload: CreateCareUnitPayload) => createCareUnit(hospitalId, payload),
    onSuccess: (unit) => {
      queryClient.setQueryData(hospitalKeys.unit(hospitalId, unit.id), unit);
      void queryClient.invalidateQueries({ queryKey: hospitalKeys.units(hospitalId) });
    },
  });
}

export function useUpdateCareUnitMutation(hospitalId: string, unitId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    meta: { silentError: true },
    mutationFn: (payload: UpdateCareUnitPayload) => updateCareUnit(unitId, payload),
    onSuccess: (unit) => {
      queryClient.setQueryData(hospitalKeys.unit(hospitalId, unitId), unit);
      void queryClient.invalidateQueries({ queryKey: hospitalKeys.units(hospitalId) });
    },
  });
}

export function useSetCareUnitFacilitiesMutation(hospitalId: string, unitId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    meta: { silentError: true },
    mutationFn: (facilities: CareUnitFacilityInput[]) =>
      setCareUnitFacilities(unitId, facilities),
    onSuccess: (unit) => {
      queryClient.setQueryData(hospitalKeys.unit(hospitalId, unitId), unit);
      void queryClient.invalidateQueries({ queryKey: hospitalKeys.units(hospitalId) });
    },
  });
}

export function useUpdateAvailabilityMutation(hospitalId: string, unitId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    meta: { silentError: true },
    mutationFn: (payload: UpdateAvailabilityPayload) =>
      updateCareUnitAvailability(unitId, payload),
    onSuccess: ({ careUnit }) => {
      queryClient.setQueryData(hospitalKeys.unit(hospitalId, unitId), careUnit);
      void queryClient.invalidateQueries({ queryKey: hospitalKeys.units(hospitalId) });
      void queryClient.invalidateQueries({
        queryKey: ['hospital', 'units', unitId, 'logs'],
      });
    },
  });
}

export function useSetCareUnitActiveMutation(hospitalId: string, unitId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    meta: { silentError: true },
    mutationFn: (active: boolean) =>
      active ? reactivateCareUnit(unitId) : deactivateCareUnit(unitId),
    onSuccess: (unit) => {
      queryClient.setQueryData(hospitalKeys.unit(hospitalId, unitId), unit);
      void queryClient.invalidateQueries({ queryKey: hospitalKeys.units(hospitalId) });
    },
  });
}

export function useAvailabilityLogsQuery(unitId: string, page: number, limit = 10) {
  return useQuery({
    queryKey: hospitalKeys.logs(unitId, page, limit),
    queryFn: () => listAvailabilityLogs(unitId, page, limit),
  });
}

export function useFacilitiesQuery(unitType: string | undefined, search: string) {
  return useQuery({
    queryKey: hospitalKeys.facilities(unitType, search),
    queryFn: () => listFacilities({ unitType, search, limit: 100 }),
    staleTime: 5 * 60_000,
  });
}

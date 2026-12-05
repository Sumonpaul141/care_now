import { apiRequest } from '@/common/api/api-client';
import { endpoints } from '@/common/api/endpoints';
import type {
  AvailabilityLogDto,
  AvailabilityUpdateDto,
  CareUnitDto,
  CareUnitFacilityInput,
  CreateCareUnitPayload,
  CreateStaffPayload,
  CreatedHospitalStaffDto,
  FacilityDto,
  HospitalDto,
  HospitalStaffDto,
  RegisterHospitalPayload,
  UpdateAvailabilityPayload,
  UpdateCareUnitPayload,
  UpdateHospitalPayload,
  UpdateStaffPayload,
} from '@/common/types/hospital.types';

export async function registerHospital(
  payload: RegisterHospitalPayload,
): Promise<HospitalDto> {
  const { data } = await apiRequest<HospitalDto>(endpoints.hospital.register, {
    method: 'POST',
    body: payload,
  });
  return data;
}

export async function getMyHospital(): Promise<HospitalDto> {
  const { data } = await apiRequest<HospitalDto>(endpoints.hospital.me);
  return data;
}

export async function getHospital(id: string): Promise<HospitalDto> {
  const { data } = await apiRequest<HospitalDto>(endpoints.hospital.byId(id));
  return data;
}

export async function updateHospital(
  id: string,
  payload: UpdateHospitalPayload,
): Promise<HospitalDto> {
  const { data } = await apiRequest<HospitalDto>(endpoints.hospital.byId(id), {
    method: 'PATCH',
    body: payload,
  });
  return data;
}

export async function listHospitalStaff(hospitalId: string): Promise<HospitalStaffDto[]> {
  const { data } = await apiRequest<HospitalStaffDto[]>(endpoints.hospital.staff(hospitalId));
  return data;
}

export async function createHospitalStaff(
  hospitalId: string,
  payload: CreateStaffPayload,
): Promise<CreatedHospitalStaffDto> {
  const { data } = await apiRequest<CreatedHospitalStaffDto>(
    endpoints.hospital.staff(hospitalId),
    { method: 'POST', body: payload },
  );
  return data;
}

export async function updateHospitalStaff(
  hospitalId: string,
  staffId: string,
  payload: UpdateStaffPayload,
): Promise<HospitalStaffDto> {
  const { data } = await apiRequest<HospitalStaffDto>(
    endpoints.hospital.staffMember(hospitalId, staffId),
    { method: 'PATCH', body: payload },
  );
  return data;
}

export async function listCareUnits(hospitalId: string): Promise<CareUnitDto[]> {
  const { data } = await apiRequest<CareUnitDto[]>(endpoints.hospital.careUnits(hospitalId));
  return data;
}

export async function getCareUnit(hospitalId: string, unitId: string): Promise<CareUnitDto> {
  const { data } = await apiRequest<CareUnitDto>(
    endpoints.hospital.careUnit(hospitalId, unitId),
  );
  return data;
}

export async function createCareUnit(
  hospitalId: string,
  payload: CreateCareUnitPayload,
): Promise<CareUnitDto> {
  const { data } = await apiRequest<CareUnitDto>(endpoints.hospital.careUnits(hospitalId), {
    method: 'POST',
    body: payload,
  });
  return data;
}

export async function updateCareUnit(
  unitId: string,
  payload: UpdateCareUnitPayload,
): Promise<CareUnitDto> {
  const { data } = await apiRequest<CareUnitDto>(endpoints.careUnit.byId(unitId), {
    method: 'PATCH',
    body: payload,
  });
  return data;
}

export async function setCareUnitFacilities(
  unitId: string,
  facilities: CareUnitFacilityInput[],
): Promise<CareUnitDto> {
  const { data } = await apiRequest<CareUnitDto>(endpoints.careUnit.facilities(unitId), {
    method: 'PUT',
    body: { facilities },
  });
  return data;
}

export async function updateCareUnitAvailability(
  unitId: string,
  payload: UpdateAvailabilityPayload,
): Promise<AvailabilityUpdateDto> {
  const { data } = await apiRequest<AvailabilityUpdateDto>(
    endpoints.careUnit.availability(unitId),
    { method: 'PATCH', body: payload },
  );
  return data;
}

export async function deactivateCareUnit(unitId: string): Promise<CareUnitDto> {
  const { data } = await apiRequest<CareUnitDto>(endpoints.careUnit.deactivate(unitId), {
    method: 'POST',
  });
  return data;
}

export async function reactivateCareUnit(unitId: string): Promise<CareUnitDto> {
  const { data } = await apiRequest<CareUnitDto>(endpoints.careUnit.reactivate(unitId), {
    method: 'POST',
  });
  return data;
}

export interface AvailabilityLogPage {
  items: AvailabilityLogDto[];
  totalItems: number;
  page: number;
  limit: number;
}

export async function listAvailabilityLogs(
  unitId: string,
  page = 1,
  limit = 20,
): Promise<AvailabilityLogPage> {
  const query = new URLSearchParams({ page: String(page), limit: String(limit) });
  const { data, meta } = await apiRequest<AvailabilityLogDto[]>(
    `${endpoints.careUnit.availabilityLogs(unitId)}?${query.toString()}`,
  );
  return {
    items: data,
    totalItems: meta?.totalItems ?? data.length,
    page: meta?.page ?? page,
    limit: meta?.limit ?? limit,
  };
}

export interface FacilityQuery {
  unitType?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export interface FacilityPage {
  items: FacilityDto[];
  totalItems: number;
  page: number;
  limit: number;
}

export async function listFacilities(query: FacilityQuery = {}): Promise<FacilityPage> {
  const params = new URLSearchParams();
  if (query.unitType) params.set('unitType', query.unitType);
  if (query.search) params.set('search', query.search);
  params.set('page', String(query.page ?? 1));
  params.set('limit', String(query.limit ?? 100));

  const { data, meta } = await apiRequest<FacilityDto[]>(
    `${endpoints.facility.list}?${params.toString()}`,
  );
  return {
    items: data,
    totalItems: meta?.totalItems ?? data.length,
    page: meta?.page ?? query.page ?? 1,
    limit: meta?.limit ?? query.limit ?? 100,
  };
}

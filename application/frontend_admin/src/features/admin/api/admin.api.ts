import { apiRequest } from '@/common/api/api-client';
import { endpoints } from '@/common/api/endpoints';
import type {
  AdminHospitalDto,
  AdminHospitalListQuery,
  AdminHospitalListResult,
  AdminUserDto,
  AdminUserListQuery,
  AdminUserListResult,
  CreateAdminHospitalPayload,
  CreatedAdminHospitalDto,
  ReviewHospitalPayload,
  UpdateUserStatusPayload,
} from '@/common/types/admin.types';
import type { HospitalDto, UpdateHospitalPayload } from '@/common/types/hospital.types';

function buildQuery(query: Record<string, string | number | undefined>): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === '') continue;
    params.set(key, String(value));
  }
  const encoded = params.toString();
  return encoded ? `?${encoded}` : '';
}

export async function listAdminUsers(
  query: AdminUserListQuery = {},
): Promise<AdminUserListResult> {
  const { data, meta } = await apiRequest<AdminUserDto[]>(
    `${endpoints.admin.users}${buildQuery({
      page: query.page,
      limit: query.limit,
      role: query.role,
      status: query.status,
      search: query.search,
    })}`,
  );

  return {
    items: data,
    meta: meta ?? {
      page: query.page ?? 1,
      limit: query.limit ?? data.length,
      totalItems: data.length,
      totalPages: 1,
      hasNext: false,
      hasPrev: false,
    },
  };
}

export async function updateAdminUserStatus(
  id: string,
  payload: UpdateUserStatusPayload,
): Promise<AdminUserDto> {
  const { data } = await apiRequest<AdminUserDto>(endpoints.admin.userStatus(id), {
    method: 'PATCH',
    body: payload,
  });
  return data;
}

export async function listAdminHospitals(
  query: AdminHospitalListQuery = {},
): Promise<AdminHospitalListResult> {
  const { data, meta } = await apiRequest<AdminHospitalDto[]>(
    `${endpoints.hospital.list}${buildQuery({
      page: query.page,
      limit: query.limit,
      status: query.status,
      type: query.type,
      city: query.city,
      search: query.search,
    })}`,
  );

  return {
    items: data,
    meta: meta ?? {
      page: query.page ?? 1,
      limit: query.limit ?? data.length,
      totalItems: data.length,
      totalPages: 1,
      hasNext: false,
      hasPrev: false,
    },
  };
}

export async function listHospitalCities(): Promise<string[]> {
  const { data } = await apiRequest<string[]>(endpoints.hospital.cities);
  return data;
}

export async function createAdminHospital(
  payload: CreateAdminHospitalPayload,
): Promise<CreatedAdminHospitalDto> {
  const { data } = await apiRequest<CreatedAdminHospitalDto>(
    endpoints.admin.hospitals,
    {
      method: 'POST',
      body: payload,
    },
  );
  return data;
}

export async function reviewHospital(
  id: string,
  payload: ReviewHospitalPayload,
): Promise<AdminHospitalDto> {
  const { data } = await apiRequest<AdminHospitalDto>(endpoints.hospital.review(id), {
    method: 'POST',
    body: payload,
  });
  return data;
}

export async function getAdminHospital(id: string): Promise<HospitalDto> {
  const { data } = await apiRequest<HospitalDto>(endpoints.hospital.byId(id));
  return data;
}

export async function updateAdminHospital(
  id: string,
  payload: UpdateHospitalPayload,
): Promise<HospitalDto> {
  const { data } = await apiRequest<HospitalDto>(endpoints.admin.hospital(id), {
    method: 'PATCH',
    body: payload,
  });
  return data;
}

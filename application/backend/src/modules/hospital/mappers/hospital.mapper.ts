import type { Hospital, Prisma } from '@prisma/client';
import type { HospitalResponseDto } from '../dtos/response/hospital.response.dto';
import type { HospitalModel } from '../models/hospital.model';

function toDocumentList(value: Prisma.JsonValue | null): string[] | null {
  if (!Array.isArray(value)) return null;
  return value.filter((item): item is string => typeof item === 'string');
}

export function toHospitalModel(record: Hospital): HospitalModel {
  return {
    id: record.id,
    name: record.name,
    type: record.type,
    registrationNumber: record.registrationNumber,
    address: record.address,
    city: record.city,
    district: record.district,
    division: record.division,
    latitude: record.latitude === null ? null : Number(record.latitude),
    longitude: record.longitude === null ? null : Number(record.longitude),
    phone: record.phone,
    emergencyPhone: record.emergencyPhone,
    email: record.email,
    supportingDocuments: toDocumentList(record.supportingDocuments),
    status: record.status,
    allowQueuing: record.allowQueuing,
    rejectionReason: record.rejectionReason,
    profileReviewRequired: record.profileReviewRequired,
    isActive: record.isActive,
    reviewedById: record.reviewedById,
    reviewedAt: record.reviewedAt,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
}

export function toHospitalResponseDto(model: HospitalModel): HospitalResponseDto {
  return {
    id: model.id,
    name: model.name,
    type: model.type,
    registrationNumber: model.registrationNumber,
    address: model.address,
    city: model.city,
    district: model.district,
    division: model.division,
    latitude: model.latitude,
    longitude: model.longitude,
    phone: model.phone,
    emergencyPhone: model.emergencyPhone,
    email: model.email,
    supportingDocuments: model.supportingDocuments,
    status: model.status,
    allowQueuing: model.allowQueuing,
    rejectionReason: model.rejectionReason,
    profileReviewRequired: model.profileReviewRequired,
    isActive: model.isActive,
    careUnitTypes: model.careUnitTypes ?? [],
    lastAvailabilityUpdateAt: model.lastAvailabilityUpdateAt ?? null,
    reviewedAt: model.reviewedAt,
    createdAt: model.createdAt,
    updatedAt: model.updatedAt,
  };
}

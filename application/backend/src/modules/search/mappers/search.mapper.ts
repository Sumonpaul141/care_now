import type {
  CareUnit,
  CareUnitFacility,
  Facility,
  Hospital,
} from '@prisma/client';
import type {
  CareUnitSearchDetailDto,
  CareUnitSearchItemDto,
  SearchFacilityDto,
  SearchHospitalDto,
} from '../dtos/response/search.response.dto';
import type {
  SearchCareUnitComputed,
  SearchCareUnitModel,
  SearchFacilityModel,
  SearchHospitalModel,
} from '../models/search.model';

type SearchRecord = CareUnit & {
  hospital: Hospital;
  facilities: Array<CareUnitFacility & { facility: Facility }>;
};

function toHospitalModel(record: Hospital): SearchHospitalModel {
  return {
    id: record.id,
    name: record.name,
    type: record.type,
    address: record.address,
    city: record.city,
    district: record.district,
    division: record.division,
    latitude: record.latitude === null ? null : Number(record.latitude),
    longitude: record.longitude === null ? null : Number(record.longitude),
    phone: record.phone,
    emergencyPhone: record.emergencyPhone,
    email: record.email,
  };
}

function toFacilityModel(
  record: CareUnitFacility & { facility: Facility },
): SearchFacilityModel {
  return {
    id: record.facility.id,
    code: record.facility.code,
    name: record.facility.name,
    category: record.facility.category,
    quantity: record.quantity,
  };
}

export function toSearchCareUnitModel(
  record: SearchRecord,
  activeHolds: number,
): SearchCareUnitModel {
  return {
    id: record.id,
    name: record.name,
    type: record.type,
    floorBlock: record.floorBlock,
    totalBeds: record.totalBeds,
    availableBeds: record.availableBeds,
    pricePerDayMinor: record.pricePerDayMinor,
    status: record.status,
    notes: record.notes,
    lastAvailabilityUpdateAt: record.lastAvailabilityUpdateAt,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
    hospital: toHospitalModel(record.hospital),
    facilities: record.facilities.map(toFacilityModel),
    activeHolds,
  };
}

function toFacilityDto(model: SearchFacilityModel): SearchFacilityDto {
  return {
    id: model.id,
    code: model.code,
    name: model.name,
    category: model.category,
    quantity: model.quantity,
  };
}

function toHospitalDto(model: SearchHospitalModel): SearchHospitalDto {
  return {
    id: model.id,
    name: model.name,
    type: model.type,
    address: model.address,
    city: model.city,
    district: model.district,
    division: model.division,
    latitude: model.latitude,
    longitude: model.longitude,
    phone: model.phone,
    emergencyPhone: model.emergencyPhone,
    email: model.email,
  };
}

export function toCareUnitSearchItemDto(
  model: SearchCareUnitComputed,
): CareUnitSearchItemDto {
  return {
    id: model.id,
    name: model.name,
    type: model.type,
    effectiveAvailableBeds: model.effectiveAvailableBeds,
    totalBeds: model.totalBeds,
    status: model.effectiveStatus,
    pricePerDayMinor: model.pricePerDayMinor,
    distanceKm: model.distanceKm,
    facilities: model.facilities.map(toFacilityDto),
    hospital: toHospitalDto(model.hospital),
    lastAvailabilityUpdateAt: model.lastAvailabilityUpdateAt,
    isStale: model.isStale,
  };
}

export function toCareUnitSearchDetailDto(
  model: SearchCareUnitComputed,
): CareUnitSearchDetailDto {
  return {
    ...toCareUnitSearchItemDto(model),
    availableBeds: model.availableBeds,
    activeHolds: model.activeHolds,
    floorBlock: model.floorBlock,
    notes: model.notes,
    createdAt: model.createdAt,
    updatedAt: model.updatedAt,
  };
}

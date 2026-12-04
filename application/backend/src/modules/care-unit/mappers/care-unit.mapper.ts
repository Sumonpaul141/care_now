import type { CareUnit, Facility } from '@prisma/client';
import type {
  CareUnitFacilityResponseDto,
  CareUnitResponseDto,
} from '../dtos/response/care-unit.response.dto';
import type { FacilityResponseDto } from '../dtos/response/facility.response.dto';
import type {
  CareUnitFacilityModel,
  FacilityModel,
} from '../models/facility.model';
import type { CareUnitModel } from '../models/care-unit.model';

export function toCareUnitModel(record: CareUnit): CareUnitModel {
  return {
    id: record.id,
    hospitalId: record.hospitalId,
    name: record.name,
    type: record.type,
    floorBlock: record.floorBlock,
    totalBeds: record.totalBeds,
    availableBeds: record.availableBeds,
    pricePerDayMinor: record.pricePerDayMinor,
    status: record.status,
    notes: record.notes,
    isActive: record.isActive,
    lastAvailabilityUpdateAt: record.lastAvailabilityUpdateAt,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
}

export function toFacilityModel(record: Facility): FacilityModel {
  return {
    id: record.id,
    code: record.code,
    name: record.name,
    category: record.category,
    applicableUnitTypes: record.applicableUnitTypes,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
}

export function toFacilityResponseDto(model: FacilityModel): FacilityResponseDto {
  return {
    id: model.id,
    code: model.code,
    name: model.name,
    category: model.category,
    applicableUnitTypes: model.applicableUnitTypes,
    createdAt: model.createdAt,
    updatedAt: model.updatedAt,
  };
}

export function toCareUnitResponseDto(
  model: CareUnitModel,
  facilities: CareUnitFacilityModel[],
  metrics: {
    effectiveAvailableBeds: number;
    activeHolds: number;
    suggestedStatus: CareUnitModel['status'];
    isStale: boolean;
  },
): CareUnitResponseDto {
  return {
    id: model.id,
    hospitalId: model.hospitalId,
    name: model.name,
    type: model.type,
    floorBlock: model.floorBlock,
    totalBeds: model.totalBeds,
    availableBeds: model.availableBeds,
    effectiveAvailableBeds: metrics.effectiveAvailableBeds,
    activeHolds: metrics.activeHolds,
    pricePerDayMinor: model.pricePerDayMinor,
    status: model.status,
    suggestedStatus: metrics.suggestedStatus,
    notes: model.notes,
    isActive: model.isActive,
    isStale: metrics.isStale,
    lastAvailabilityUpdateAt: model.lastAvailabilityUpdateAt,
    facilities: facilities.map(toCareUnitFacilityResponseDto),
    createdAt: model.createdAt,
    updatedAt: model.updatedAt,
  };
}

export function toCareUnitFacilityResponseDto(
  model: CareUnitFacilityModel,
): CareUnitFacilityResponseDto {
  return {
    facilityId: model.facilityId,
    code: model.facility.code,
    name: model.facility.name,
    category: model.facility.category,
    quantity: model.quantity,
  };
}

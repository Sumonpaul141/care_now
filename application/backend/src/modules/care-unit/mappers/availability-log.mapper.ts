import type { CareUnitAvailabilityLog, User } from '@prisma/client';
import type { AvailabilityLogResponseDto } from '../dtos/response/availability-log.response.dto';
import type { AvailabilityLogModel } from '../models/availability-log.model';

type LogRecord = CareUnitAvailabilityLog & {
  changedBy: Pick<User, 'fullName'> | null;
};

export function toAvailabilityLogModel(record: LogRecord): AvailabilityLogModel {
  return {
    id: record.id,
    careUnitId: record.careUnitId,
    changedById: record.changedById,
    oldAvailableBeds: record.oldAvailableBeds,
    newAvailableBeds: record.newAvailableBeds,
    oldStatus: record.oldStatus,
    newStatus: record.newStatus,
    note: record.note,
    createdAt: record.createdAt,
    changedByName: record.changedBy?.fullName ?? null,
  };
}

export function toAvailabilityLogResponseDto(
  model: AvailabilityLogModel,
): AvailabilityLogResponseDto {
  return {
    id: model.id,
    careUnitId: model.careUnitId,
    changedById: model.changedById,
    changedByName: model.changedByName,
    oldAvailableBeds: model.oldAvailableBeds,
    newAvailableBeds: model.newAvailableBeds,
    oldStatus: model.oldStatus,
    newStatus: model.newStatus,
    note: model.note,
    createdAt: model.createdAt,
  };
}

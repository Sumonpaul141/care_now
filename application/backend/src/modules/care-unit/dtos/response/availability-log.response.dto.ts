import type { AvailabilityStatus } from '@prisma/client';
import type { CareUnitResponseDto } from './care-unit.response.dto';

export interface AvailabilityLogResponseDto {
  id: string;
  careUnitId: string;
  changedById: string | null;
  changedByName: string | null;
  oldAvailableBeds: number;
  newAvailableBeds: number;
  oldStatus: AvailabilityStatus;
  newStatus: AvailabilityStatus;
  note: string | null;
  createdAt: Date;
}

export interface AvailabilityUpdateResponseDto {
  careUnit: CareUnitResponseDto;
  change: AvailabilityLogResponseDto;
}

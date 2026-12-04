import type { AvailabilityStatus } from '@prisma/client';

export interface AvailabilityLogModel {
  id: string;
  careUnitId: string;
  changedById: string | null;
  oldAvailableBeds: number;
  newAvailableBeds: number;
  oldStatus: AvailabilityStatus;
  newStatus: AvailabilityStatus;
  note: string | null;
  createdAt: Date;
  changedByName: string | null;
}

import { AvailabilityStatus } from '@prisma/client';

/** FR-AV-03: 0 = FULL, at or below the threshold = LIMITED, otherwise AVAILABLE. */
export function suggestAvailabilityStatus(
  availableBeds: number,
  totalBeds: number,
  thresholdPercent: number,
): AvailabilityStatus {
  if (availableBeds <= 0) return AvailabilityStatus.FULL;
  const threshold = Math.min(Math.max(thresholdPercent, 0), 100);
  return (availableBeds / totalBeds) * 100 <= threshold
    ? AvailabilityStatus.LIMITED
    : AvailabilityStatus.AVAILABLE;
}

/** FR-AV-05: flag data older than the configured number of hours. */
export function isAvailabilityStale(
  lastUpdatedAt: Date,
  now: Date,
  staleHours: number,
): boolean {
  return now.getTime() - lastUpdatedAt.getTime() > staleHours * 60 * 60 * 1000;
}

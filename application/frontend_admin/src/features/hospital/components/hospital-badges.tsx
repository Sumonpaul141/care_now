'use client';

import type { AvailabilityStatus, HospitalStatus } from '@/common/types/hospital.types';
import { Badge } from '@/shared/components/ui/badge';
import { useDictionary } from '@/shared/providers/locale-provider';

const hospitalTone: Record<HospitalStatus, 'success' | 'warning' | 'danger' | 'neutral'> = {
  PENDING: 'warning',
  VERIFIED: 'success',
  REJECTED: 'danger',
  SUSPENDED: 'danger',
};

export function HospitalStatusBadge({ status }: { status: HospitalStatus }) {
  const dictionary = useDictionary();
  return <Badge tone={hospitalTone[status]}>{dictionary.hospital.status[status]}</Badge>;
}

const unitTone: Record<AvailabilityStatus, 'success' | 'warning' | 'danger' | 'neutral'> = {
  AVAILABLE: 'success',
  LIMITED: 'warning',
  FULL: 'danger',
  CLOSED: 'neutral',
};

export function UnitStatusBadge({ status }: { status: AvailabilityStatus }) {
  const dictionary = useDictionary();
  return <Badge tone={unitTone[status]}>{dictionary.hospital.unitStatus[status]}</Badge>;
}

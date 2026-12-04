import type { CareUnitType } from '@prisma/client';

export interface FacilityResponseDto {
  id: string;
  code: string;
  name: string;
  category: string;
  applicableUnitTypes: CareUnitType[];
  createdAt: Date;
  updatedAt: Date;
}

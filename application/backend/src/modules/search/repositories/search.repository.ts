import { Injectable } from '@nestjs/common';
import {
  AvailabilityStatus,
  Prisma,
  type CareUnit,
  type CareUnitFacility,
  type Facility,
  type Hospital,
} from '@prisma/client';
import { PrismaService } from '../../../shared/database/prisma.service';
import { toSearchCareUnitModel } from '../mappers/search.mapper';
import type {
  SearchCareUnitModel,
  SearchQueryModel,
} from '../models/search.model';

type SearchRecord = CareUnit & {
  hospital: Hospital;
  facilities: Array<CareUnitFacility & { facility: Facility }>;
};

const include = {
  hospital: true,
  facilities: {
    include: { facility: true },
    orderBy: { facility: { name: 'asc' } },
  },
} satisfies Prisma.CareUnitInclude;

const PUBLIC_HOSPITAL: Prisma.HospitalWhereInput = {
  status: 'VERIFIED',
  isActive: true,
};

@Injectable()
export class SearchRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findMany(query: SearchQueryModel): Promise<SearchCareUnitModel[]> {
    const records = await this.prisma.careUnit.findMany({
      where: this.buildWhere(query),
      include,
      orderBy: { name: 'asc' },
    });
    return this.withActiveHolds(records);
  }

  async findPublicById(id: string): Promise<SearchCareUnitModel | null> {
    const record = await this.prisma.careUnit.findFirst({
      where: {
        id,
        isActive: true,
        status: { not: AvailabilityStatus.CLOSED },
        hospital: PUBLIC_HOSPITAL,
      },
      include,
    });
    if (!record) return null;
    const holds = await this.countActiveHolds([id], new Date());
    return toSearchCareUnitModel(record, holds.get(id) ?? 0);
  }

  private buildWhere(query: SearchQueryModel): Prisma.CareUnitWhereInput {
    const hospitalWhere: Prisma.HospitalWhereInput = {
      ...PUBLIC_HOSPITAL,
      ...(query.city
        ? { city: { contains: query.city, mode: 'insensitive' } }
        : {}),
      ...(query.district
        ? { district: { contains: query.district, mode: 'insensitive' } }
        : {}),
      ...(query.hospitalType ? { type: query.hospitalType } : {}),
    };

    const text = query.search;
    const textWhere: Prisma.CareUnitWhereInput[] | undefined = text
      ? [
          { name: { contains: text, mode: 'insensitive' } },
          { hospital: { name: { contains: text, mode: 'insensitive' } } },
          { hospital: { city: { contains: text, mode: 'insensitive' } } },
          { hospital: { district: { contains: text, mode: 'insensitive' } } },
          { hospital: { division: { contains: text, mode: 'insensitive' } } },
          { hospital: { address: { contains: text, mode: 'insensitive' } } },
        ]
      : undefined;

    const facilityWhere: Prisma.CareUnitWhereInput | undefined =
      query.facilityIds.length === 0
        ? undefined
        : query.facilityMode === 'all'
          ? {
              AND: query.facilityIds.map((facilityId) => ({
                facilities: { some: { facilityId } },
              })),
            }
          : { facilities: { some: { facilityId: { in: query.facilityIds } } } };

    const priceWhere: Prisma.IntFilter | undefined =
      query.priceMinMinor === undefined && query.priceMaxMinor === undefined
        ? undefined
        : {
            ...(query.priceMinMinor !== undefined
              ? { gte: query.priceMinMinor }
              : {}),
            ...(query.priceMaxMinor !== undefined
              ? { lte: query.priceMaxMinor }
              : {}),
          };

    return {
      isActive: true,
      status: { not: AvailabilityStatus.CLOSED },
      hospital: hospitalWhere,
      ...(query.unitType ? { type: query.unitType } : {}),
      ...(priceWhere ? { pricePerDayMinor: priceWhere } : {}),
      ...(facilityWhere ?? {}),
      ...(textWhere ? { OR: textWhere } : {}),
    };
  }

  private async withActiveHolds(
    records: SearchRecord[],
  ): Promise<SearchCareUnitModel[]> {
    if (records.length === 0) return [];
    const holds = await this.countActiveHolds(
      records.map((record) => record.id),
      new Date(),
    );
    return records.map((record) =>
      toSearchCareUnitModel(record, holds.get(record.id) ?? 0),
    );
  }

  private async countActiveHolds(
    careUnitIds: string[],
    now: Date,
  ): Promise<Map<string, number>> {
    if (careUnitIds.length === 0) return new Map();
    const rows = await this.prisma.reservation.groupBy({
      by: ['careUnitId'],
      where: {
        careUnitId: { in: careUnitIds },
        status: { in: ['HELD', 'CONFIRMED'] },
        OR: [{ holdExpiresAt: null }, { holdExpiresAt: { gt: now } }],
      },
      _count: { _all: true },
    });
    return new Map(rows.map((row) => [row.careUnitId, row._count._all]));
  }
}

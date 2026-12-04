import { Injectable } from '@nestjs/common';
import {
  Prisma,
  type AvailabilityStatus,
  type CareUnit,
} from '@prisma/client';
import { PrismaService } from '../../../shared/database/prisma.service';
import type { DbClient } from '../../../shared/database/database.types';
import { toAvailabilityLogModel } from '../mappers/availability-log.mapper';
import {
  toCareUnitModel,
  toFacilityModel,
} from '../mappers/care-unit.mapper';
import type { AvailabilityLogModel } from '../models/availability-log.model';
import type {
  CareUnitModel,
  CreateCareUnitInput,
  UpdateCareUnitInput,
} from '../models/care-unit.model';
import type {
  CareUnitFacilityModel,
  FacilityInput,
} from '../models/facility.model';

const withFacility = { facility: true } satisfies Prisma.CareUnitFacilityInclude;

@Injectable()
export class CareUnitRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string, db: DbClient = this.prisma): Promise<CareUnitModel | null> {
    const record = await db.careUnit.findUnique({ where: { id } });
    return record ? toCareUnitModel(record) : null;
  }

  async findByHospitalAndName(
    hospitalId: string,
    name: string,
    db: DbClient = this.prisma,
  ): Promise<CareUnitModel | null> {
    const record = await db.careUnit.findUnique({
      where: { hospitalId_name: { hospitalId, name } },
    });
    return record ? toCareUnitModel(record) : null;
  }

  async listByHospital(
    hospitalId: string,
    db: DbClient = this.prisma,
  ): Promise<CareUnitModel[]> {
    const records = await db.careUnit.findMany({
      where: { hospitalId },
      orderBy: [{ isActive: 'desc' }, { name: 'asc' }],
    });
    return records.map(toCareUnitModel);
  }

  async create(
    input: CreateCareUnitInput,
    db: DbClient = this.prisma,
  ): Promise<CareUnitModel> {
    const record = await db.careUnit.create({ data: input });
    return toCareUnitModel(record);
  }

  async update(
    id: string,
    input: UpdateCareUnitInput,
    db: DbClient = this.prisma,
  ): Promise<CareUnitModel> {
    const data: Prisma.CareUnitUpdateInput = {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.type !== undefined ? { type: input.type } : {}),
      ...(input.floorBlock !== undefined ? { floorBlock: input.floorBlock } : {}),
      ...(input.totalBeds !== undefined ? { totalBeds: input.totalBeds } : {}),
      ...(input.availableBeds !== undefined
        ? { availableBeds: input.availableBeds }
        : {}),
      ...(input.pricePerDayMinor !== undefined
        ? { pricePerDayMinor: input.pricePerDayMinor }
        : {}),
      ...(input.status !== undefined ? { status: input.status } : {}),
      ...(input.notes !== undefined ? { notes: input.notes } : {}),
      ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
      ...(input.lastAvailabilityUpdateAt !== undefined
        ? { lastAvailabilityUpdateAt: input.lastAvailabilityUpdateAt }
        : {}),
    };
    const record = await db.careUnit.update({ where: { id }, data });
    return toCareUnitModel(record);
  }

  /** Locks the row so old/new availability values are serialized. */
  async lockForUpdate(
    id: string,
    tx: Prisma.TransactionClient,
  ): Promise<CareUnitModel | null> {
    const locked = await tx.$queryRaw<Array<{ id: string }>>`
      SELECT "id" FROM "care_units" WHERE "id" = ${id}::uuid FOR UPDATE
    `;
    if (locked.length === 0) return null;
    const record = await tx.careUnit.findUnique({ where: { id } });
    return record ? toCareUnitModel(record) : null;
  }

  async listFacilitiesForUnits(
    careUnitIds: string[],
    db: DbClient = this.prisma,
  ): Promise<CareUnitFacilityModel[]> {
    if (careUnitIds.length === 0) return [];
    const records = await db.careUnitFacility.findMany({
      where: { careUnitId: { in: careUnitIds } },
      include: withFacility,
      orderBy: { facility: { name: 'asc' } },
    });
    return records.map((record) => ({
      id: record.id,
      careUnitId: record.careUnitId,
      facilityId: record.facilityId,
      quantity: record.quantity,
      facility: toFacilityModel(record.facility),
    }));
  }

  listFacilities(
    careUnitId: string,
    db: DbClient = this.prisma,
  ): Promise<CareUnitFacilityModel[]> {
    return this.listFacilitiesForUnits([careUnitId], db);
  }

  async replaceFacilities(
    careUnitId: string,
    facilities: FacilityInput[],
    tx: Prisma.TransactionClient,
  ): Promise<void> {
    await tx.careUnitFacility.deleteMany({ where: { careUnitId } });
    if (facilities.length === 0) return;
    await tx.careUnitFacility.createMany({
      data: facilities.map((item) => ({
        careUnitId,
        facilityId: item.facilityId,
        quantity: item.quantity,
      })),
    });
  }

  countActiveHolds(
    careUnitId: string,
    now: Date,
    db: DbClient = this.prisma,
  ): Promise<number> {
    return db.reservation.count({
      where: {
        careUnitId,
        status: { in: ['HELD', 'CONFIRMED'] },
        OR: [{ holdExpiresAt: null }, { holdExpiresAt: { gt: now } }],
      },
    });
  }

  async countActiveHoldsForUnits(
    careUnitIds: string[],
    now: Date,
    db: DbClient = this.prisma,
  ): Promise<Map<string, number>> {
    if (careUnitIds.length === 0) return new Map();
    const rows = await db.reservation.groupBy({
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

  async createAvailabilityLog(
    input: {
      careUnitId: string;
      changedById: string | null;
      oldAvailableBeds: number;
      newAvailableBeds: number;
      oldStatus: AvailabilityStatus;
      newStatus: AvailabilityStatus;
      note: string | null;
    },
    db: DbClient = this.prisma,
  ): Promise<AvailabilityLogModel> {
    const record = await db.careUnitAvailabilityLog.create({
      data: input,
      include: { changedBy: { select: { fullName: true } } },
    });
    return toAvailabilityLogModel(record);
  }

  async listAvailabilityLogs(
    careUnitId: string,
    page: number,
    limit: number,
    db: DbClient = this.prisma,
  ): Promise<{ items: AvailabilityLogModel[]; total: number }> {
    const where = { careUnitId };
    const [records, total] = await Promise.all([
      db.careUnitAvailabilityLog.findMany({
        where,
        include: { changedBy: { select: { fullName: true } } },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      db.careUnitAvailabilityLog.count({ where }),
    ]);
    return { items: records.map(toAvailabilityLogModel), total };
  }
}

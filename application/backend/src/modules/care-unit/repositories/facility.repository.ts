import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../../shared/database/prisma.service';
import type { DbClient } from '../../../shared/database/database.types';
import { toFacilityModel } from '../mappers/care-unit.mapper';
import type {
  CreateFacilityInput,
  FacilityModel,
  ListFacilitiesQuery,
  UpdateFacilityInput,
} from '../models/facility.model';

@Injectable()
export class FacilityRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string, db: DbClient = this.prisma): Promise<FacilityModel | null> {
    const record = await db.facility.findUnique({ where: { id } });
    return record ? toFacilityModel(record) : null;
  }

  async findByIds(
    ids: string[],
    db: DbClient = this.prisma,
  ): Promise<FacilityModel[]> {
    if (ids.length === 0) return [];
    const records = await db.facility.findMany({ where: { id: { in: ids } } });
    return records.map(toFacilityModel);
  }

  async findByCode(code: string, db: DbClient = this.prisma): Promise<FacilityModel | null> {
    const record = await db.facility.findUnique({ where: { code } });
    return record ? toFacilityModel(record) : null;
  }

  async list(
    query: ListFacilitiesQuery,
  ): Promise<{ items: FacilityModel[]; total: number }> {
    const where: Prisma.FacilityWhereInput = {
      ...(query.unitType ? { applicableUnitTypes: { has: query.unitType } } : {}),
      ...(query.category
        ? { category: { contains: query.category, mode: 'insensitive' } }
        : {}),
      ...(query.search
        ? {
            OR: [
              { code: { contains: query.search, mode: 'insensitive' } },
              { name: { contains: query.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };
    const [records, total] = await Promise.all([
      this.prisma.facility.findMany({
        where,
        orderBy: [{ category: 'asc' }, { name: 'asc' }],
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      this.prisma.facility.count({ where }),
    ]);
    return { items: records.map(toFacilityModel), total };
  }

  async create(
    input: CreateFacilityInput,
    db: DbClient = this.prisma,
  ): Promise<FacilityModel> {
    const record = await db.facility.create({ data: input });
    return toFacilityModel(record);
  }

  async update(
    id: string,
    input: UpdateFacilityInput,
    db: DbClient = this.prisma,
  ): Promise<FacilityModel> {
    const record = await db.facility.update({
      where: { id },
      data: {
        ...(input.code !== undefined ? { code: input.code } : {}),
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.category !== undefined ? { category: input.category } : {}),
        ...(input.applicableUnitTypes !== undefined
          ? { applicableUnitTypes: input.applicableUnitTypes }
          : {}),
      },
    });
    return toFacilityModel(record);
  }

  countAttachmentsOutsideTypes(
    facilityId: string,
    unitTypes: FacilityModel['applicableUnitTypes'],
    db: DbClient = this.prisma,
  ): Promise<number> {
    return db.careUnitFacility.count({
      where: {
        facilityId,
        careUnit: { type: { notIn: unitTypes } },
      },
    });
  }
}

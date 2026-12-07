import { Injectable } from '@nestjs/common';
import { Prisma, type Hospital } from '@prisma/client';
import { PrismaService } from '../../../shared/database/prisma.service';
import type { DbClient } from '../../../shared/database/database.types';
import { toHospitalModel } from '../mappers/hospital.mapper';
import type {
  CreateHospitalInput,
  HospitalModel,
  ListHospitalsQuery,
  UpdateHospitalInput,
} from '../models/hospital.model';

@Injectable()
export class HospitalRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string, db: DbClient = this.prisma): Promise<HospitalModel | null> {
    const record = await db.hospital.findUnique({ where: { id } });
    return record ? toHospitalModel(record) : null;
  }

  async findByRegistrationNumber(
    registrationNumber: string,
    db: DbClient = this.prisma,
  ): Promise<HospitalModel | null> {
    const record = await db.hospital.findUnique({ where: { registrationNumber } });
    return record ? toHospitalModel(record) : null;
  }

  async create(input: CreateHospitalInput, db: DbClient = this.prisma): Promise<HospitalModel> {
    const record = await db.hospital.create({
      data: {
        name: input.name,
        type: input.type,
        registrationNumber: input.registrationNumber,
        address: input.address,
        city: input.city,
        district: input.district,
        division: input.division,
        latitude: input.latitude,
        longitude: input.longitude,
        phone: input.phone,
        emergencyPhone: input.emergencyPhone,
        email: input.email,
        ...(input.supportingDocuments
          ? { supportingDocuments: input.supportingDocuments }
          : {}),
        allowQueuing: input.allowQueuing,
        ...(input.status !== undefined ? { status: input.status } : {}),
        ...(input.rejectionReason !== undefined
          ? { rejectionReason: input.rejectionReason }
          : {}),
        ...(input.profileReviewRequired !== undefined
          ? { profileReviewRequired: input.profileReviewRequired }
          : {}),
        ...(input.reviewedById !== undefined
          ? { reviewedById: input.reviewedById }
          : {}),
        ...(input.reviewedAt !== undefined ? { reviewedAt: input.reviewedAt } : {}),
      },
    });
    return toHospitalModel(record);
  }

  async update(
    id: string,
    input: UpdateHospitalInput,
    db: DbClient = this.prisma,
  ): Promise<HospitalModel> {
    const record = await db.hospital.update({
      where: { id },
      data: this.toUpdateData(input),
    });
    return toHospitalModel(record);
  }

  async list(
    query: ListHospitalsQuery,
  ): Promise<{ items: HospitalModel[]; total: number }> {
    const where: Prisma.HospitalWhereInput = {
      ...(query.status ? { status: query.status } : {}),
      ...(query.type ? { type: query.type } : {}),
      ...(query.city ? { city: { contains: query.city, mode: 'insensitive' } } : {}),
      ...(query.reviewRequired !== undefined
        ? { profileReviewRequired: query.reviewRequired }
        : {}),
      ...(query.search
        ? {
            OR: [
              { name: { contains: query.search, mode: 'insensitive' } },
              { registrationNumber: { contains: query.search, mode: 'insensitive' } },
              { city: { contains: query.search, mode: 'insensitive' } },
              { district: { contains: query.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [records, total] = await this.prisma.$transaction([
      this.prisma.hospital.findMany({
        where,
        include: {
          careUnits: {
            select: { type: true, lastAvailabilityUpdateAt: true },
          },
        },
        orderBy: [{ createdAt: 'desc' }],
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      this.prisma.hospital.count({ where }),
    ]);

    return {
      items: records.map((record) => {
        const model = toHospitalModel(record);
        const lastUpdate = record.careUnits.reduce<Date | null>(
          (latest, unit) =>
            !latest || unit.lastAvailabilityUpdateAt > latest
              ? unit.lastAvailabilityUpdateAt
              : latest,
          null,
        );
        return {
          ...model,
          careUnitTypes: [...new Set(record.careUnits.map((unit) => unit.type))],
          lastAvailabilityUpdateAt: lastUpdate,
        };
      }),
      total,
    };
  }

  async listCities(): Promise<string[]> {
    const rows = await this.prisma.hospital.findMany({
      distinct: ['city'],
      select: { city: true },
      orderBy: { city: 'asc' },
    });
    return rows.map((row) => row.city);
  }

  private toUpdateData(input: UpdateHospitalInput): Prisma.HospitalUpdateInput {
    return {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.type !== undefined ? { type: input.type } : {}),
      ...(input.registrationNumber !== undefined
        ? { registrationNumber: input.registrationNumber }
        : {}),
      ...(input.address !== undefined ? { address: input.address } : {}),
      ...(input.city !== undefined ? { city: input.city } : {}),
      ...(input.district !== undefined ? { district: input.district } : {}),
      ...(input.division !== undefined ? { division: input.division } : {}),
      ...(input.latitude !== undefined ? { latitude: input.latitude } : {}),
      ...(input.longitude !== undefined ? { longitude: input.longitude } : {}),
      ...(input.phone !== undefined ? { phone: input.phone } : {}),
      ...(input.emergencyPhone !== undefined
        ? { emergencyPhone: input.emergencyPhone }
        : {}),
      ...(input.email !== undefined ? { email: input.email } : {}),
      ...(input.supportingDocuments !== undefined
        ? {
            supportingDocuments:
              input.supportingDocuments === null
                ? Prisma.DbNull
                : input.supportingDocuments,
          }
        : {}),
      ...(input.allowQueuing !== undefined ? { allowQueuing: input.allowQueuing } : {}),
      ...(input.status !== undefined ? { status: input.status } : {}),
      ...(input.rejectionReason !== undefined
        ? { rejectionReason: input.rejectionReason }
        : {}),
      ...(input.profileReviewRequired !== undefined
        ? { profileReviewRequired: input.profileReviewRequired }
        : {}),
      ...(input.reviewedById !== undefined ? { reviewedById: input.reviewedById } : {}),
      ...(input.reviewedAt !== undefined ? { reviewedAt: input.reviewedAt } : {}),
    };
  }
}

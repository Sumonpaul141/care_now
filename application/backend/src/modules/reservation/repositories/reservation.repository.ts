import { Injectable } from '@nestjs/common';
import { type Prisma, Reservation, ReservationEvent } from '@prisma/client';
import { PrismaService } from '../../../shared/database/prisma.service';
import type { DbClient } from '../../../shared/database/database.types';
import {
  ACTIVE_HOLD_STATUSES,
  ACTIVE_REQUEST_STATUSES,
  OPEN_RESERVATION_STATUSES,
} from '../reservation.constants';
import { generateReferenceCode } from '../../../shared/utils/reference-code.util';

const reservationInclude = {
  patient: true,
  careUnit: {
    include: { hospital: { select: { id: true, name: true } } },
  },
  requester: {
    select: {
      role: true,
      doctorProfile: { select: { status: true } },
    },
  },
  events: { orderBy: { createdAt: 'asc' } },
} satisfies Prisma.ReservationInclude;

export type ReservationRecord = Prisma.ReservationGetPayload<{
  include: typeof reservationInclude;
}>;

export interface CreateReservationParams {
  requesterId: string;
  isVerifiedDoctor: boolean;
  careUnitId: string;
  urgency: Prisma.ReservationCreateInput['urgency'];
  isDoctorReferral: boolean;
  diagnosis: string | null;
  referralNote: string | null;
  patient: Prisma.PatientCreateWithoutReservationsInput;
  status: Reservation['status'];
  holdExpiresAt: Date | null;
  priorityScore: number;
  priorityBreakdown: Prisma.InputJsonValue;
  now: Date;
  holdMinutes: number;
  maxActivePerUser: number;
}

@Injectable()
export class ReservationRepository {
  constructor(private readonly prisma: PrismaService) {}

  /** Locks the care-unit row for the duration of the transaction. */
  private async lockCareUnit(id: string, tx: DbClient): Promise<void> {
    await tx.$queryRaw<Array<{ id: string }>>`
      SELECT "id" FROM "care_units" WHERE "id" = ${id}::uuid FOR UPDATE
    `;
  }

  async create(params: CreateReservationParams): Promise<string> {
    return this.prisma.$transaction(async (tx) => {
      await this.lockCareUnit(params.careUnitId, tx);

      const unit = await tx.careUnit.findUnique({
        where: { id: params.careUnitId },
        select: {
          id: true,
          availableBeds: true,
          isActive: true,
          status: true,
          hospital: { select: { id: true, status: true, allowQueuing: true } },
        },
      });
      if (!unit || !unit.isActive || unit.status === 'CLOSED') {
        throw new UnitUnavailableError();
      }
      if (unit.hospital.status !== 'VERIFIED') {
        throw new UnitUnavailableError();
      }

      const activeHolds = await this.countActiveHolds(params.careUnitId, params.now, tx as DbClient);
      const effective = unit.availableBeds - activeHolds;
      const canHold = effective >= 1;

      if (!canHold && !unit.hospital.allowQueuing) {
        throw new BedUnavailableError();
      }
      // When queuing, a REQUESTED record is allowed; otherwise HELD.
      const finalStatus: Reservation['status'] = canHold ? 'HELD' : 'REQUESTED';

      const duplicate = await tx.reservation.findFirst({
        where: {
          requesterId: params.requesterId,
          careUnitId: params.careUnitId,
          status: { in: [...ACTIVE_REQUEST_STATUSES] },
        },
        select: { id: true },
      });
      if (duplicate) throw new DuplicateRequestError();

      const activeCount = await tx.reservation.count({
        where: {
          requesterId: params.requesterId,
          status: { in: [...ACTIVE_REQUEST_STATUSES] },
        },
      });
      if (activeCount >= params.maxActivePerUser) {
        throw new LimitExceededError(params.maxActivePerUser);
      }

      const patient = await tx.patient.create({ data: params.patient });

      const referenceCode = await this.uniqueReferenceCode(tx);

      const reservation = await tx.reservation.create({
        data: {
          referenceCode,
          careUnitId: params.careUnitId,
          requesterId: params.requesterId,
          patientId: patient.id,
          status: finalStatus,
          urgency: params.urgency,
          isDoctorReferral: params.isDoctorReferral,
          diagnosis: params.diagnosis,
          referralNote: params.referralNote,
          priorityScore: params.priorityScore,
          priorityBreakdown: params.priorityBreakdown,
          holdExpiresAt:
            finalStatus === 'HELD' ? params.holdExpiresAt : null,
          events: {
            create: { toStatus: finalStatus },
          },
        },
      });

      return reservation.id;
    });
  }

  private async uniqueReferenceCode(tx: DbClient): Promise<string> {
    for (let attempt = 0; attempt < 5; attempt++) {
      const code = generateReferenceCode();
      const existing = await tx.reservation.findUnique({
        where: { referenceCode: code },
        select: { id: true },
      });
      if (!existing) return code;
    }
    throw new Error('Failed to generate a unique reference code.');
  }

  async countActiveHolds(
    careUnitId: string,
    now: Date,
    db: DbClient = this.prisma,
  ): Promise<number> {
    return db.reservation.count({
      where: {
        careUnitId,
        status: { in: [...ACTIVE_HOLD_STATUSES] },
        OR: [{ holdExpiresAt: null }, { holdExpiresAt: { gt: now } }],
      },
    });
  }

  async findById(id: string): Promise<ReservationRecord | null> {
    return this.prisma.reservation.findUnique({
      where: { id },
      include: reservationInclude,
    });
  }

  async findByRequester(
    requesterId: string,
    query: {
      status?: Reservation['status'];
      urgency?: Reservation['urgency'];
      page: number;
      limit: number;
    },
  ): Promise<{ items: ReservationRecord[]; total: number }> {
    const where: Prisma.ReservationWhereInput = {
      requesterId,
      ...(query.status ? { status: query.status } : {}),
      ...(query.urgency ? { urgency: query.urgency } : {}),
    };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.reservation.findMany({
        where,
        include: reservationInclude,
        orderBy: [{ createdAt: 'desc' }],
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      this.prisma.reservation.count({ where }),
    ]);
    return { items, total };
  }

  async findByHospital(
    hospitalId: string,
    query: {
      status?: Reservation['status'];
      urgency?: Reservation['urgency'];
      careUnitId?: string;
      page: number;
      limit: number;
    },
  ): Promise<{ items: ReservationRecord[]; total: number }> {
    const where: Prisma.ReservationWhereInput = {
      careUnit: { hospitalId },
      ...(query.status
        ? { status: query.status }
        : { status: { in: [...OPEN_RESERVATION_STATUSES] } }),
      ...(query.urgency ? { urgency: query.urgency } : {}),
      ...(query.careUnitId ? { careUnitId: query.careUnitId } : {}),
    };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.reservation.findMany({
        where,
        include: reservationInclude,
        orderBy: [{ priorityScore: 'desc' }, { createdAt: 'asc' }],
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      this.prisma.reservation.count({ where }),
    ]);
    return { items, total };
  }

  async transition(
    id: string,
    fromStatus: Reservation['status'],
    toStatus: Reservation['status'],
    fields: Prisma.ReservationUpdateInput,
    actorId: string | null,
    reason: string | null,
  ): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const current = await tx.reservation.findUnique({ where: { id } });
      if (!current || current.status !== fromStatus) {
        throw new TransitionMismatchError();
      }
      await tx.reservation.update({
        where: { id },
        data: { status: toStatus, ...fields },
      });
      await tx.reservationEvent.create({
        data: {
          reservationId: id,
          fromStatus,
          toStatus,
          actorId: actorId ?? null,
          reason: reason ?? null,
        },
      });
    });
  }

  /** FR-RS-10: marks holds whose window has passed as EXPIRED and releases them. */
  async expireOverdueHolds(now: Date): Promise<number> {
    const expired = await this.prisma.reservation.findMany({
      where: {
        status: { in: [...ACTIVE_HOLD_STATUSES] },
        holdExpiresAt: { lt: now },
      },
      select: { id: true, status: true },
    });
    if (expired.length === 0) return 0;
    await this.prisma.$transaction(
      expired.map((record) =>
        this.prisma.reservation.update({
          where: { id: record.id },
          data: {
            status: 'EXPIRED',
            holdExpiresAt: null,
            events: {
              create: {
                fromStatus: record.status,
                toStatus: 'EXPIRED',
                reason: 'Hold expired',
              },
            },
          },
        }),
      ),
    );
    return expired.length;
  }
}

export class UnitUnavailableError extends Error {}
export class BedUnavailableError extends Error {}
export class DuplicateRequestError extends Error {}
export class LimitExceededError extends Error {
  constructor(public readonly limit: number) {
    super();
  }
}
export class TransitionMismatchError extends Error {}

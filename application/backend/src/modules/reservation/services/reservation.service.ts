import { HttpStatus, Injectable } from "@nestjs/common";
import { type Prisma, type ReservationStatus } from "@prisma/client";
import { buildPaginationMeta } from "../../../common/dtos/pagination-meta.dto";
import type { PaginationMetaDto } from "../../../common/dtos/pagination-meta.dto";
import { ErrorCode } from "../../../common/enums/error-code.enum";
import { AppException } from "../../../common/exceptions/app.exception";
import type { AuthUser } from "../../../common/types/auth-user.type";
import { SystemConfigService } from "../../../shared/config/system-config.service";
import { HospitalAccessService } from "../../hospital/services/hospital-access.service";
import { computePriority } from "../../../shared/utils/priority.util";
import {
  BedUnavailableError,
  DuplicateRequestError,
  type ReservationRecord,
  ReservationRepository,
  TransitionMismatchError,
  UnitUnavailableError,
  LimitExceededError,
} from "../repositories/reservation.repository";
import { TRANSITIONS } from "../models/reservation.model";
import {
  ACTIVE_REQUEST_STATUSES,
  DEFAULT_CONFIRMATION_WINDOW_MINUTES,
  DEFAULT_HOLD_MINUTES,
  DEFAULT_MAX_ACTIVE_PER_USER,
  DEFAULT_PRIORITY_WEIGHTS,
  RESERVATION_CONFIRMATION_WINDOW_MINUTES_KEY,
  RESERVATION_HOLD_MINUTES_KEY,
  RESERVATION_MAX_ACTIVE_PER_USER_KEY,
  RESERVATION_PRIORITY_WEIGHTS_KEY,
  type PriorityWeights,
} from "../reservation.constants";
import { toReservationModel } from "../mappers/reservation.mapper";
import { toReservationResponseDto } from "../mappers/reservation.mapper";
import type { ReservationModel } from "../models/reservation.model";
import type { CreateReservationRequestDto } from "../dtos/request/create-reservation.request.dto";
import type { ListReservationsQueryDto } from "../dtos/request/list-reservations.query.dto";
import type { ReservationResponseDto } from "../dtos/response/reservation.response.dto";
import { UserRepository } from "src/modules/auth/repositories/user.repository";

export interface ReservationPage {
  items: ReservationResponseDto[];
  meta: PaginationMetaDto;
}

@Injectable()
export class ReservationService {
  constructor(
    private readonly reservationRepository: ReservationRepository,
    private readonly systemConfigService: SystemConfigService,
    private readonly hospitalAccessService: HospitalAccessService,
    private readonly userRepository: UserRepository,
  ) {}

  async create(
    dto: CreateReservationRequestDto,
    user: AuthUser,
  ): Promise<ReservationResponseDto> {
    await this.assertContactVerified(user.id);

    const age = computeAge(dto.patient.ageYears, dto.patient.dateOfBirth);
    if (dto.patient.ageYears === undefined && !dto.patient.dateOfBirth) {
      throw new AppException(
        ErrorCode.VALIDATION_ERROR,
        "Either age or date of birth is required.",
        HttpStatus.BAD_REQUEST,
        [
          {
            field: "patient.ageYears",
            constraints: ["Provide age or date of birth."],
          },
        ],
      );
    }
    if (age !== null && age < 18) {
      if (!dto.patient.guardianName || !dto.patient.guardianPhone) {
        throw new AppException(
          ErrorCode.VALIDATION_ERROR,
          "Guardian name and phone are required for patients under 18.",
          HttpStatus.BAD_REQUEST,
          [
            {
              field: "patient.guardianName",
              constraints: ["Required when the patient is under 18."],
            },
          ],
        );
      }
    }
    const isDoctor = dto.isDoctorReferral === true;
    if (isDoctor && !dto.diagnosis) {
      throw new AppException(
        ErrorCode.VALIDATION_ERROR,
        "A diagnosis is required for a doctor referral.",
        HttpStatus.BAD_REQUEST,
        [
          {
            field: "diagnosis",
            constraints: ["Required for doctor referrals."],
          },
        ],
      );
    }

    const isVerifiedDoctor = await this.isVerifiedDoctor(user.id);
    const now = new Date();
    const holdMinutes = await this.systemConfigService.getNumber(
      RESERVATION_HOLD_MINUTES_KEY,
      DEFAULT_HOLD_MINUTES,
    );
    const maxActive = await this.systemConfigService.getNumber(
      RESERVATION_MAX_ACTIVE_PER_USER_KEY,
      DEFAULT_MAX_ACTIVE_PER_USER,
    );
    const weights = await this.systemConfigService.getJson<PriorityWeights>(
      RESERVATION_PRIORITY_WEIGHTS_KEY,
      DEFAULT_PRIORITY_WEIGHTS,
    );

    const priority = computePriority({
      isVerifiedDoctor,
      urgency: dto.urgency,
      createdAt: now,
      now,
      weights,
    });

    try {
      const id = await this.reservationRepository.create({
        requesterId: user.id,
        isVerifiedDoctor,
        careUnitId: dto.careUnitId,
        urgency: dto.urgency,
        isDoctorReferral: isDoctor,
        diagnosis: dto.diagnosis ?? null,
        referralNote: dto.referralNote ?? null,
        patient: {
          fullName: dto.patient.fullName,
          dateOfBirth: dto.patient.dateOfBirth
            ? new Date(dto.patient.dateOfBirth)
            : null,
          ageYears: dto.patient.ageYears ?? null,
          gender: dto.patient.gender,
          contactPhone: dto.patient.contactPhone,
          guardianName: dto.patient.guardianName ?? null,
          guardianPhone: dto.patient.guardianPhone ?? null,
          conditionNotes: dto.patient.conditionNotes ?? null,
        },
        status: "REQUESTED",
        holdExpiresAt: new Date(now.getTime() + holdMinutes * 60_000),
        priorityScore: priority.score,
        priorityBreakdown:
          priority.breakdown as unknown as Prisma.InputJsonValue,
        now,
        holdMinutes,
        maxActivePerUser: maxActive,
      });
      return this.present(
        await this.reservationRepository.findById(id),
        weights,
        now,
      );
    } catch (error) {
      if (error instanceof UnitUnavailableError) {
        throw new AppException(
          ErrorCode.RESERVATION_BED_UNAVAILABLE,
          "This care unit is not available for reservations.",
          HttpStatus.BAD_REQUEST,
        );
      }
      if (error instanceof BedUnavailableError) {
        throw new AppException(
          ErrorCode.RESERVATION_BED_UNAVAILABLE,
          "No beds are currently available and this hospital does not support queuing.",
          HttpStatus.CONFLICT,
        );
      }
      if (error instanceof DuplicateRequestError) {
        throw new AppException(
          ErrorCode.RESERVATION_DUPLICATE_PATIENT,
          "You already have an active request for this care unit.",
          HttpStatus.CONFLICT,
        );
      }
      if (error instanceof LimitExceededError) {
        throw new AppException(
          ErrorCode.RESERVATION_LIMIT_EXCEEDED,
          `You can have at most ${error.limit} active requests.`,
          HttpStatus.CONFLICT,
        );
      }
      throw error;
    }
  }

  async listForRequester(
    user: AuthUser,
    query: ListReservationsQueryDto,
  ): Promise<ReservationPage> {
    const { items, total } = await this.reservationRepository.findByRequester(
      user.id,
      {
        status: query.status,
        urgency: query.urgency,
        page: query.page,
        limit: query.limit,
      },
    );
    const weights = await this.priorityWeights();
    const now = new Date();
    return {
      items: items.map((r) => this.present(r, weights, now)),
      meta: buildPaginationMeta(total, query.page, query.limit),
    };
  }

  async getForRequester(
    id: string,
    user: AuthUser,
  ): Promise<ReservationResponseDto> {
    const record = await this.reservationRepository.findById(id);
    if (!record || record.requesterId !== user.id) {
      throw new AppException(
        ErrorCode.COMMON_NOT_FOUND,
        "Reservation not found.",
        HttpStatus.NOT_FOUND,
      );
    }
    const weights = await this.priorityWeights();
    return this.present(record, weights, new Date());
  }

  async cancel(
    id: string,
    user: AuthUser,
    reason?: string,
  ): Promise<ReservationResponseDto> {
    const record = await this.reservationRepository.findById(id);
    if (!record || record.requesterId !== user.id) {
      throw new AppException(
        ErrorCode.COMMON_NOT_FOUND,
        "Reservation not found.",
        HttpStatus.NOT_FOUND,
      );
    }
    this.assertTransition(record.status, "CANCELLED");
    await this.reservationRepository.transition(
      id,
      record.status,
      "CANCELLED",
      { holdExpiresAt: null, cancellationReason: reason ?? null },
      user.id,
      reason ?? null,
    );
    return this.afterTransition(id);
  }

  async listForHospital(
    hospitalId: string,
    user: AuthUser,
    query: ListReservationsQueryDto,
  ): Promise<ReservationPage> {
    await this.hospitalAccessService.requireStaffAccess(user.id, hospitalId);
    await this.reservationRepository.expireOverdueHolds(new Date());
    const { items, total } = await this.reservationRepository.findByHospital(
      hospitalId,
      {
        status: query.status,
        urgency: query.urgency,
        careUnitId: query.careUnitId,
        page: query.page,
        limit: query.limit,
      },
    );
    const weights = await this.priorityWeights();
    const now = new Date();
    return {
      items: items.map((r) => this.present(r, weights, now)),
      meta: buildPaginationMeta(total, query.page, query.limit),
    };
  }

  async confirm(
    hospitalId: string,
    id: string,
    user: AuthUser,
  ): Promise<ReservationResponseDto> {
    await this.hospitalAccessService.requireStaffAccess(user.id, hospitalId);
    const record = await this.requireRecord(id);
    this.assertTransition(record.status, "CONFIRMED");
    const window = await this.systemConfigService.getNumber(
      RESERVATION_CONFIRMATION_WINDOW_MINUTES_KEY,
      DEFAULT_CONFIRMATION_WINDOW_MINUTES,
    );
    const now = new Date();
    await this.reservationRepository.transition(
      id,
      record.status,
      "CONFIRMED",
      {
        holdExpiresAt: new Date(now.getTime() + window * 60_000),
        confirmedAt: now,
      },
      user.id,
      null,
    );
    return this.afterTransition(id);
  }

  async reject(
    hospitalId: string,
    id: string,
    user: AuthUser,
    reason: string,
  ): Promise<ReservationResponseDto> {
    if (!reason) {
      throw new AppException(
        ErrorCode.VALIDATION_ERROR,
        "A rejection reason is required.",
        HttpStatus.BAD_REQUEST,
        [{ field: "reason", constraints: ["Required."] }],
      );
    }
    await this.hospitalAccessService.requireStaffAccess(user.id, hospitalId);
    const record = await this.requireRecord(id);
    this.assertTransition(record.status, "REJECTED");
    await this.reservationRepository.transition(
      id,
      record.status,
      "REJECTED",
      { holdExpiresAt: null, rejectionReason: reason },
      user.id,
      reason,
    );
    return this.afterTransition(id);
  }

  async admit(
    hospitalId: string,
    id: string,
    user: AuthUser,
  ): Promise<ReservationResponseDto> {
    await this.hospitalAccessService.requireStaffAccess(user.id, hospitalId);
    const record = await this.requireRecord(id);
    this.assertTransition(record.status, "ADMITTED");
    await this.reservationRepository.transition(
      id,
      record.status,
      "ADMITTED",
      { holdExpiresAt: null },
      user.id,
      null,
    );
    return this.afterTransition(id);
  }

  async noShow(
    hospitalId: string,
    id: string,
    user: AuthUser,
  ): Promise<ReservationResponseDto> {
    await this.hospitalAccessService.requireStaffAccess(user.id, hospitalId);
    const record = await this.requireRecord(id);
    this.assertTransition(record.status, "NO_SHOW");
    await this.reservationRepository.transition(
      id,
      record.status,
      "NO_SHOW",
      { holdExpiresAt: null },
      user.id,
      null,
    );
    return this.afterTransition(id);
  }

  // --- helpers ---------------------------------------------------------------

  private async afterTransition(id: string): Promise<ReservationResponseDto> {
    const weights = await this.priorityWeights();
    return this.present(
      await this.reservationRepository.findById(id),
      weights,
      new Date(),
    );
  }

  private async requireRecord(id: string) {
    const record = await this.reservationRepository.findById(id);
    if (!record) {
      throw new AppException(
        ErrorCode.COMMON_NOT_FOUND,
        "Reservation not found.",
        HttpStatus.NOT_FOUND,
      );
    }
    return record;
  }

  private assertTransition(
    from: ReservationStatus,
    to: ReservationStatus,
  ): void {
    if (!TRANSITIONS[from].includes(to)) {
      throw new AppException(
        ErrorCode.RESERVATION_INVALID_TRANSITION,
        `Cannot move a reservation from ${from} to ${to}.`,
        HttpStatus.CONFLICT,
      );
    }
  }

  private async isVerifiedDoctor(userId: string): Promise<boolean> {
    return this.userRepository.isVerifiedDoctor(userId);
  }

  private async assertContactVerified(userId: string): Promise<void> {
    const isContactVerified =
      await this.userRepository.isContactVerified(userId);
    if (!isContactVerified) {
      throw new AppException(
        ErrorCode.AUTH_FORBIDDEN,
        "A contact-verified account is required to request a reservation.",
        HttpStatus.FORBIDDEN,
      );
    }
  }

  private async priorityWeights(): Promise<PriorityWeights> {
    return this.systemConfigService.getJson<PriorityWeights>(
      RESERVATION_PRIORITY_WEIGHTS_KEY,
      DEFAULT_PRIORITY_WEIGHTS,
    );
  }

  /** Builds the model, adding the live waiting-time component to priority. */
  private present(
    record: ReservationRecord | null,
    weights: PriorityWeights,
    now: Date,
  ): ReservationResponseDto {
    if (!record) {
      throw new AppException(
        ErrorCode.COMMON_NOT_FOUND,
        "Reservation not found.",
        HttpStatus.NOT_FOUND,
      );
    }
    const createdAt = record.createdAt;
    const elapsedMinutes = Math.max(
      0,
      (now.getTime() - createdAt.getTime()) / 60000,
    );
    const waiting = Math.min(
      weights.waitingCap,
      Math.floor(elapsedMinutes / 5) * weights.waitingPerFiveMinutes,
    );
    const storedBreakdown = (record.priorityBreakdown ?? {
      verifiedDoctor: 0,
      urgency: 0,
      waiting: 0,
    }) as { verifiedDoctor: number; urgency: number; waiting: number };
    const score = Math.max(0, Math.min(100, record.priorityScore + waiting));
    const isVerifiedDoctor =
      record.requester.role === "DOCTOR" &&
      record.requester.doctorProfile?.status === "VERIFIED";
    const model: ReservationModel = toReservationModel(
      record,
      isVerifiedDoctor,
      score,
      {
        verifiedDoctor: storedBreakdown.verifiedDoctor,
        urgency: storedBreakdown.urgency,
        waiting,
      },
    );
    return toReservationResponseDto(model);
  }
}

function computeAge(ageYears?: number, dateOfBirth?: string): number | null {
  if (ageYears !== undefined && ageYears !== null) return ageYears;
  if (!dateOfBirth) return null;
  const dob = new Date(dateOfBirth);
  const diff = Date.now() - dob.getTime();
  return Math.floor(diff / (365.25 * 24 * 60 * 60 * 1000));
}

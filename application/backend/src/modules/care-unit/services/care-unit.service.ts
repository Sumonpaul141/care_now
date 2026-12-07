import { HttpStatus, Injectable } from '@nestjs/common';
import { AvailabilityStatus, type CareUnitType } from '@prisma/client';
import { buildPaginationMeta } from '../../../common/dtos/pagination-meta.dto';
import type { PaginationMetaDto } from '../../../common/dtos/pagination-meta.dto';
import { ErrorCode } from '../../../common/enums/error-code.enum';
import { AppException } from '../../../common/exceptions/app.exception';
import type { AuthUser } from '../../../common/types/auth-user.type';
import { SystemConfigService } from '../../../shared/config/system-config.service';
import { TransactionService } from '../../../shared/database/transaction.service';
import {
  isAvailabilityStale,
  suggestAvailabilityStatus,
} from '../../../shared/utils/availability.util';
import { HospitalAccessService } from '../../hospital/services/hospital-access.service';
import {
  AVAILABILITY_LIMITED_THRESHOLD_KEY,
  AVAILABILITY_STALE_THRESHOLD_KEY,
  DEFAULT_LIMITED_THRESHOLD_PERCENT,
  DEFAULT_STALE_THRESHOLD_HOURS,
} from '../care-unit.constants';
import type {
  AvailabilityUpdateResponseDto,
  AvailabilityLogResponseDto,
} from '../dtos/response/availability-log.response.dto';
import type { CareUnitResponseDto } from '../dtos/response/care-unit.response.dto';
import type {
  CareUnitFacilityItemDto,
  CreateCareUnitRequestDto,
} from '../dtos/request/create-care-unit.request.dto';
import type { ListAvailabilityLogsQueryDto } from '../dtos/request/list-availability-logs.query.dto';
import type { SetCareUnitFacilitiesRequestDto } from '../dtos/request/set-facilities.request.dto';
import type { UpdateAvailabilityRequestDto } from '../dtos/request/update-availability.request.dto';
import type { UpdateCareUnitRequestDto } from '../dtos/request/update-care-unit.request.dto';
import { toAvailabilityLogResponseDto } from '../mappers/availability-log.mapper';
import { toCareUnitResponseDto } from '../mappers/care-unit.mapper';
import type { CareUnitModel } from '../models/care-unit.model';
import type { CareUnitFacilityModel, FacilityInput } from '../models/facility.model';
import { CareUnitRepository } from '../repositories/care-unit.repository';
import { FacilityRepository } from '../repositories/facility.repository';

export interface CareUnitPage {
  items: CareUnitResponseDto[];
  meta: PaginationMetaDto;
}

export interface AvailabilityLogPage {
  items: AvailabilityLogResponseDto[];
  meta: PaginationMetaDto;
}

@Injectable()
export class CareUnitService {
  constructor(
    private readonly careUnitRepository: CareUnitRepository,
    private readonly facilityService: FacilityRepository,
    private readonly hospitalAccessService: HospitalAccessService,
    private readonly systemConfigService: SystemConfigService,
    private readonly transactionService: TransactionService,
  ) {}

  async create(
    hospitalId: string,
    user: AuthUser,
    dto: CreateCareUnitRequestDto,
  ): Promise<CareUnitResponseDto> {
    const access = await this.hospitalAccessService.requireAdminAccess(user.id, hospitalId);
    this.hospitalAccessService.assertOperational(access.hospital);
    if (dto.availableBeds > dto.totalBeds) {
      throw this.validation(
        'availableBeds',
        'Available beds cannot exceed total beds.',
      );
    }
    if (await this.careUnitRepository.findByHospitalAndName(hospitalId, dto.name)) {
      throw this.conflict('A care unit with this name already exists in the hospital.');
    }

    const facilityInputs = await this.resolveFacilities(dto.facilities, dto.type);
    const threshold = await this.systemConfigService.getNumber(
      AVAILABILITY_LIMITED_THRESHOLD_KEY,
      DEFAULT_LIMITED_THRESHOLD_PERCENT,
    );
    const status = suggestAvailabilityStatus(dto.availableBeds, dto.totalBeds, threshold);

    const created = await this.transactionService.run(async (tx) => {
      const unit = await this.careUnitRepository.create(
        {
          hospitalId,
          name: dto.name,
          type: dto.type,
          floorBlock: dto.floorBlock ?? null,
          totalBeds: dto.totalBeds,
          availableBeds: dto.availableBeds,
          pricePerDayMinor: dto.pricePerDayMinor,
          status,
          notes: dto.notes ?? null,
        },
        tx,
      );
      await this.careUnitRepository.replaceFacilities(unit.id, facilityInputs, tx);
      return unit;
    });

    return (await this.presentMany([created]))[0];
  }

  async list(hospitalId: string, user: AuthUser): Promise<CareUnitResponseDto[]> {
    await this.hospitalAccessService.requireStaffAccess(user.id, hospitalId);
    const units = await this.careUnitRepository.listByHospital(hospitalId);
    return this.presentMany(units);
  }

  async getForHospital(
    hospitalId: string,
    id: string,
    user: AuthUser,
  ): Promise<CareUnitResponseDto> {
    await this.hospitalAccessService.requireStaffAccess(user.id, hospitalId);
    const unit = await this.requireUnit(id);
    if (unit.hospitalId !== hospitalId) {
      throw this.notFound('Care unit not found.');
    }
    return (await this.presentMany([unit]))[0];
  }

  async update(
    id: string,
    user: AuthUser,
    dto: UpdateCareUnitRequestDto,
  ): Promise<CareUnitResponseDto> {
    const existing = await this.requireUnit(id);
    await this.hospitalAccessService.requireAdminAccess(user.id, existing.hospitalId);
    this.hospitalAccessService.assertOperational(
      (await this.hospitalAccessService.requireStaffAccess(user.id, existing.hospitalId)).hospital,
    );

    const threshold = await this.systemConfigService.getNumber(
      AVAILABILITY_LIMITED_THRESHOLD_KEY,
      DEFAULT_LIMITED_THRESHOLD_PERCENT,
    );

    const updated = await this.transactionService.run(async (tx) => {
      const current = await this.careUnitRepository.lockForUpdate(id, tx);
      if (!current) throw this.notFound('Care unit not found.');

      if (dto.name && dto.name !== current.name) {
        const nameTaken = await this.careUnitRepository.findByHospitalAndName(
          current.hospitalId,
          dto.name,
          tx,
        );
        if (nameTaken && nameTaken.id !== current.id) {
          throw this.conflict('A care unit with this name already exists in the hospital.');
        }
      }

      if (dto.type && dto.type !== current.type) {
        const links = await this.careUnitRepository.listFacilities(current.id, tx);
        const incompatible = links.filter(
          (link) => !link.facility.applicableUnitTypes.includes(dto.type as CareUnitType),
        );
        if (incompatible.length > 0) {
          throw this.facilityInvalid(
            'Remove facilities that do not support the new unit type first.',
          );
        }
      }

      if (dto.status !== undefined && dto.status !== AvailabilityStatus.CLOSED) {
        throw this.validation(
          'status',
          'Only CLOSED can be set manually; other statuses are calculated from bed counts.',
        );
      }

      const totalBeds = dto.totalBeds ?? current.totalBeds;
      const availableBeds = dto.availableBeds ?? current.availableBeds;
      if (availableBeds > totalBeds) {
        throw this.validation(
          'availableBeds',
          'Available beds cannot exceed total beds.',
        );
      }
      const activeHolds = await this.careUnitRepository.countActiveHolds(current.id, new Date(), tx);
      if (totalBeds < activeHolds) {
        throw this.validation(
          'totalBeds',
          `Total beds cannot be lower than the ${activeHolds} active hold(s).`,
        );
      }

      const availabilityChanged =
        totalBeds !== current.totalBeds || availableBeds !== current.availableBeds;
      const status =
        dto.status === AvailabilityStatus.CLOSED
          ? AvailabilityStatus.CLOSED
          : availabilityChanged && current.status !== AvailabilityStatus.CLOSED
            ? suggestAvailabilityStatus(availableBeds, totalBeds, threshold)
            : current.status;
      const statusChanged = status !== current.status;
      const now = new Date();

      const next = await this.careUnitRepository.update(
        current.id,
        {
          ...(dto.name !== undefined ? { name: dto.name } : {}),
          ...(dto.type !== undefined ? { type: dto.type } : {}),
          ...(dto.floorBlock !== undefined ? { floorBlock: dto.floorBlock } : {}),
          ...(dto.totalBeds !== undefined ? { totalBeds: dto.totalBeds } : {}),
          ...(dto.availableBeds !== undefined
            ? { availableBeds: dto.availableBeds }
            : {}),
          ...(dto.pricePerDayMinor !== undefined
            ? { pricePerDayMinor: dto.pricePerDayMinor }
            : {}),
          ...(dto.notes !== undefined ? { notes: dto.notes } : {}),
          ...((availabilityChanged || statusChanged)
            ? { status, lastAvailabilityUpdateAt: now }
            : {}),
        },
        tx,
      );

      if (availabilityChanged || statusChanged) {
        await this.careUnitRepository.createAvailabilityLog(
          {
            careUnitId: current.id,
            changedById: user.id,
            oldAvailableBeds: current.availableBeds,
            newAvailableBeds: next.availableBeds,
            oldStatus: current.status,
            newStatus: next.status,
            note: 'Care unit details updated.',
          },
          tx,
        );
      }
      return next;
    });

    return (await this.presentMany([updated]))[0];
  }

  async setFacilities(
    id: string,
    user: AuthUser,
    dto: SetCareUnitFacilitiesRequestDto,
  ): Promise<CareUnitResponseDto> {
    const existing = await this.requireUnit(id);
    await this.hospitalAccessService.requireAdminAccess(user.id, existing.hospitalId);
    this.hospitalAccessService.assertOperational(
      (await this.hospitalAccessService.requireStaffAccess(user.id, existing.hospitalId)).hospital,
    );

    const inputs = await this.resolveFacilities(dto.facilities, existing.type);
    await this.transactionService.run((tx) =>
      this.careUnitRepository.replaceFacilities(existing.id, inputs, tx),
    );
    return (await this.presentMany([existing]))[0];
  }

  async setActive(
    id: string,
    user: AuthUser,
    isActive: boolean,
  ): Promise<CareUnitResponseDto> {
    const existing = await this.requireUnit(id);
    await this.hospitalAccessService.requireAdminAccess(user.id, existing.hospitalId);

    if (!isActive) {
      const holds = await this.careUnitRepository.countActiveHolds(id, new Date());
      if (holds > 0) {
        throw new AppException(
          ErrorCode.CARE_UNIT_DEACTIVATION_BLOCKED,
          `This unit has ${holds} held or confirmed reservation(s). Resolve them before deactivating.`,
          HttpStatus.CONFLICT,
        );
      }
    } else {
      this.hospitalAccessService.assertOperational(
        (await this.hospitalAccessService.requireStaffAccess(user.id, existing.hospitalId)).hospital,
      );
    }

    const updated = await this.careUnitRepository.update(existing.id, { isActive });
    return (await this.presentMany([updated]))[0];
  }

  async updateAvailability(
    id: string,
    user: AuthUser,
    dto: UpdateAvailabilityRequestDto,
  ): Promise<AvailabilityUpdateResponseDto> {
    const existing = await this.requireUnit(id);
    const access = await this.hospitalAccessService.requireStaffAccess(user.id, existing.hospitalId);
    this.hospitalAccessService.assertOperational(access.hospital);

    const hasAbsolute = dto.availableBeds !== undefined;
    const hasDelta = dto.delta !== undefined;
    if (hasAbsolute && hasDelta) {
      throw this.validation('availableBeds', 'Send either availableBeds or delta, not both.');
    }
    if (!hasAbsolute && !hasDelta && dto.status === undefined) {
      throw this.validation(
        'availableBeds',
        'Provide availableBeds, delta, or status.',
      );
    }
    if (dto.status !== undefined && dto.status !== AvailabilityStatus.CLOSED) {
      throw this.validation(
        'status',
        'Only CLOSED can be set manually; other statuses are calculated from bed counts.',
      );
    }

    const threshold = await this.systemConfigService.getNumber(
      AVAILABILITY_LIMITED_THRESHOLD_KEY,
      DEFAULT_LIMITED_THRESHOLD_PERCENT,
    );

    const result = await this.transactionService.run(async (tx) => {
      const current = await this.careUnitRepository.lockForUpdate(id, tx);
      if (!current) throw this.notFound('Care unit not found.');

      const availableBeds = hasAbsolute
        ? (dto.availableBeds as number)
        : hasDelta
          ? current.availableBeds + (dto.delta as number)
          : current.availableBeds;
      if (availableBeds < 0 || availableBeds > current.totalBeds) {
        throw this.validation(
          'availableBeds',
          `Available beds must be between 0 and ${current.totalBeds}.`,
        );
      }

      const status =
        dto.status === AvailabilityStatus.CLOSED
          ? AvailabilityStatus.CLOSED
          : suggestAvailabilityStatus(availableBeds, current.totalBeds, threshold);

      const unit = await this.careUnitRepository.update(
        current.id,
        {
          availableBeds,
          status,
          lastAvailabilityUpdateAt: new Date(),
        },
        tx,
      );
      const change = await this.careUnitRepository.createAvailabilityLog(
        {
          careUnitId: current.id,
          changedById: user.id,
          oldAvailableBeds: current.availableBeds,
          newAvailableBeds: availableBeds,
          oldStatus: current.status,
          newStatus: status,
          note: dto.note ?? null,
        },
        tx,
      );
      return { unit, change };
    });

    return {
      careUnit: (await this.presentMany([result.unit]))[0],
      change: toAvailabilityLogResponseDto(result.change),
    };
  }

  async listAvailabilityLogs(
    id: string,
    user: AuthUser,
    query: ListAvailabilityLogsQueryDto,
  ): Promise<AvailabilityLogPage> {
    const unit = await this.requireUnit(id);
    await this.hospitalAccessService.requireStaffAccess(user.id, unit.hospitalId);
    const { items, total } = await this.careUnitRepository.listAvailabilityLogs(
      id,
      query.page,
      query.limit,
    );
    return {
      items: items.map(toAvailabilityLogResponseDto),
      meta: buildPaginationMeta(total, query.page, query.limit),
    };
  }

  private async presentMany(units: CareUnitModel[]): Promise<CareUnitResponseDto[]> {
    if (units.length === 0) return [];
    const ids = units.map((unit) => unit.id);
    const [facilities, holds, threshold, staleHours] = await Promise.all([
      this.careUnitRepository.listFacilitiesForUnits(ids),
      this.careUnitRepository.countActiveHoldsForUnits(ids, new Date()),
      this.systemConfigService.getNumber(
        AVAILABILITY_LIMITED_THRESHOLD_KEY,
        DEFAULT_LIMITED_THRESHOLD_PERCENT,
      ),
      this.systemConfigService.getNumber(
        AVAILABILITY_STALE_THRESHOLD_KEY,
        DEFAULT_STALE_THRESHOLD_HOURS,
      ),
    ]);

    const byUnit = new Map<string, CareUnitFacilityModel[]>();
    for (const item of facilities) {
      const list = byUnit.get(item.careUnitId) ?? [];
      list.push(item);
      byUnit.set(item.careUnitId, list);
    }

    const now = new Date();
    return units.map((unit) => {
      const activeHolds = holds.get(unit.id) ?? 0;
      return toCareUnitResponseDto(unit, byUnit.get(unit.id) ?? [], {
        activeHolds,
        effectiveAvailableBeds: Math.max(unit.availableBeds - activeHolds, 0),
        suggestedStatus: suggestAvailabilityStatus(
          unit.availableBeds,
          unit.totalBeds,
          threshold,
        ),
        isStale: isAvailabilityStale(unit.lastAvailabilityUpdateAt, now, staleHours),
      });
    });
  }

  private async resolveFacilities(
    items: CareUnitFacilityItemDto[] | undefined,
    unitType: CareUnitType,
  ): Promise<FacilityInput[]> {
    if (!items?.length) return [];
    const ids = items.map((item) => item.facilityId);
    if (new Set(ids).size !== ids.length) {
      throw this.facilityInvalid('Attach each facility only once.');
    }

    const found = await this.facilityService.findByIds(ids);
    if (found.length !== ids.length) {
      throw this.facilityInvalid('One or more facilities do not exist.');
    }
    const byId = new Map(found.map((facility) => [facility.id, facility]));
    for (const item of items) {
      const facility = byId.get(item.facilityId);
      if (!facility?.applicableUnitTypes.includes(unitType)) {
        throw this.facilityInvalid(
          `Facility ${facility?.name ?? item.facilityId} does not apply to ${unitType}.`,
        );
      }
    }
    return items.map((item) => ({
      facilityId: item.facilityId,
      quantity: item.quantity ?? null,
    }));
  }

  private async requireUnit(id: string): Promise<CareUnitModel> {
    const unit = await this.careUnitRepository.findById(id);
    if (!unit) throw this.notFound('Care unit not found.');
    return unit;
  }

  private notFound(message: string): AppException {
    return new AppException(ErrorCode.COMMON_NOT_FOUND, message, HttpStatus.NOT_FOUND);
  }

  private conflict(message: string): AppException {
    return new AppException(ErrorCode.COMMON_CONFLICT, message, HttpStatus.CONFLICT);
  }

  private validation(field: string, message: string): AppException {
    return new AppException(
      ErrorCode.VALIDATION_ERROR,
      'Validation failed',
      HttpStatus.BAD_REQUEST,
      [{ field, constraints: [message] }],
    );
  }

  private facilityInvalid(message: string): AppException {
    return new AppException(
      ErrorCode.CARE_UNIT_FACILITY_INVALID,
      message,
      HttpStatus.BAD_REQUEST,
    );
  }
}

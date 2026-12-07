import { HttpStatus, Injectable } from '@nestjs/common';
import {
  HospitalStaffRole,
  HospitalStatus,
  OtpPurpose,
  UserRole,
} from '@prisma/client';
import { ErrorCode } from '../../../common/enums/error-code.enum';
import { AppException } from '../../../common/exceptions/app.exception';
import type { AuthUser } from '../../../common/types/auth-user.type';
import { normalizePhone } from '../../../common/utils/phone.util';
import { SystemConfigService } from '../../../shared/config/system-config.service';
import { TransactionService } from '../../../shared/database/transaction.service';
import { suggestAvailabilityStatus } from '../../../shared/utils/availability.util';
import { OtpService } from '../../auth/services/otp.service';
import {
  AVAILABILITY_LIMITED_THRESHOLD_KEY,
  DEFAULT_LIMITED_THRESHOLD_PERCENT,
} from '../../care-unit/care-unit.constants';
import { toCareUnitResponseDto } from '../../care-unit/mappers/care-unit.mapper';
import { CareUnitRepository } from '../../care-unit/repositories/care-unit.repository';
import type { StaffOtpDto } from '../../hospital/dtos/response/created-staff.response.dto';
import type { HospitalResponseDto } from '../../hospital/dtos/response/hospital.response.dto';
import type { UpdateHospitalRequestDto } from '../../hospital/dtos/request/update-hospital.request.dto';
import { toHospitalResponseDto } from '../../hospital/mappers/hospital.mapper';
import { toStaffResponseDto } from '../../hospital/mappers/hospital-staff.mapper';
import { HospitalRepository } from '../../hospital/repositories/hospital.repository';
import { HospitalStaffRepository } from '../../hospital/repositories/hospital-staff.repository';
import type {
  AdminHospitalCareUnitDto,
  CreateAdminHospitalRequestDto,
} from '../dtos/request/create-admin-hospital.request.dto';
import type { CreatedAdminHospitalResponseDto } from '../dtos/response/created-admin-hospital.response.dto';
import { AdminUserRepository } from '../repositories/admin-user.repository';

const OWNER_ROLES: UserRole[] = [
  UserRole.PUBLIC,
  UserRole.HOSPITAL_STAFF,
  UserRole.HOSPITAL_ADMIN,
];

@Injectable()
export class AdminHospitalService {
  constructor(
    private readonly hospitalRepository: HospitalRepository,
    private readonly hospitalStaffRepository: HospitalStaffRepository,
    private readonly careUnitRepository: CareUnitRepository,
    private readonly adminUserRepository: AdminUserRepository,
    private readonly otpService: OtpService,
    private readonly systemConfigService: SystemConfigService,
    private readonly transactionService: TransactionService,
  ) {}

  async create(
    actor: AuthUser,
    dto: CreateAdminHospitalRequestDto,
  ): Promise<CreatedAdminHospitalResponseDto> {
    this.validateCareUnits(dto.careUnits);

    if (
      await this.hospitalRepository.findByRegistrationNumber(
        dto.registrationNumber,
      )
    ) {
      throw this.conflict(
        'This hospital registration number is already in use.',
      );
    }

    const ownerPhone = normalizePhone(dto.admin.phone);
    const ownerEmail = dto.admin.email ?? null;
    const existingOwner =
      await this.hospitalStaffRepository.findUserByPhone(ownerPhone);

    if (existingOwner) {
      if (!existingOwner.isActive) {
        throw new AppException(
          ErrorCode.AUTH_ACCOUNT_INACTIVE,
          'A disabled account already uses this phone number.',
          HttpStatus.CONFLICT,
        );
      }
      if (!OWNER_ROLES.includes(existingOwner.role)) {
        throw this.conflict(
          'This account cannot become a hospital administrator.',
        );
      }
      if (await this.hospitalStaffRepository.findActiveByUserId(existingOwner.id)) {
        throw this.conflict(
          'This account already belongs to an active hospital.',
        );
      }
      if (ownerEmail) {
        const emailOwner =
          await this.hospitalStaffRepository.findUserByEmail(ownerEmail);
        if (emailOwner && emailOwner.id !== existingOwner.id) {
          throw this.conflict('This email address is already registered.');
        }
      }
    } else if (
      ownerEmail &&
      (await this.hospitalStaffRepository.findUserByEmail(ownerEmail))
    ) {
      throw this.conflict('This email address is already registered.');
    }

    const threshold = await this.systemConfigService.getNumber(
      AVAILABILITY_LIMITED_THRESHOLD_KEY,
      DEFAULT_LIMITED_THRESHOLD_PERCENT,
    );

    const result = await this.transactionService.run(async (tx) => {
      const hospital = await this.hospitalRepository.create(
        {
          name: dto.name,
          type: dto.type,
          registrationNumber: dto.registrationNumber,
          address: dto.address,
          city: dto.city,
          district: dto.district,
          division: dto.division,
          latitude: dto.latitude ?? null,
          longitude: dto.longitude ?? null,
          phone: dto.phone,
          emergencyPhone: dto.emergencyPhone,
          email: dto.email ?? null,
          supportingDocuments: dto.supportingDocuments ?? null,
          allowQueuing: dto.allowQueuing ?? true,
          status: HospitalStatus.VERIFIED,
          rejectionReason: null,
          profileReviewRequired: false,
          reviewedById: actor.id,
          reviewedAt: new Date(),
        },
        tx,
      );

      const ownerUser = existingOwner
        ? existingOwner.role === UserRole.HOSPITAL_ADMIN
          ? existingOwner
          : await this.hospitalStaffRepository.updateUserRole(
              existingOwner.id,
              UserRole.HOSPITAL_ADMIN,
              tx,
            )
        : await this.hospitalStaffRepository.createUser(
            {
              role: UserRole.HOSPITAL_ADMIN,
              fullName: dto.admin.fullName,
              phone: ownerPhone,
              email: ownerEmail,
              preferredLocale: dto.admin.preferredLocale ?? 'en',
            },
            tx,
          );

      const owner = await this.hospitalStaffRepository.create(
        {
          hospitalId: hospital.id,
          userId: ownerUser.id,
          role: HospitalStaffRole.ADMIN,
        },
        tx,
      );

      let otp: StaffOtpDto | undefined;
      if (!ownerUser.phoneVerifiedAt) {
        const issued = await this.otpService.issue(
          ownerUser.id,
          ownerUser.phone,
          OtpPurpose.REGISTER,
          tx,
        );
        otp = {
          target: issued.otp.target,
          purpose: issued.otp.purpose,
          expiresAt: issued.otp.expiresAt,
          ...(issued.devCode ? { devCode: issued.devCode } : {}),
        };
      }

      const careUnits = [];
      for (const draft of dto.careUnits ?? []) {
        const unit = await this.careUnitRepository.create(
          {
            hospitalId: hospital.id,
            name: draft.name,
            type: draft.type,
            floorBlock: draft.floorBlock ?? null,
            totalBeds: draft.totalBeds,
            availableBeds: draft.availableBeds,
            pricePerDayMinor: draft.pricePerDayMinor,
            status: suggestAvailabilityStatus(
              draft.availableBeds,
              draft.totalBeds,
              threshold,
            ),
            notes: draft.notes ?? null,
          },
          tx,
        );
        careUnits.push(unit);
      }

      await this.adminUserRepository.createAuditLog(
        {
          actorId: actor.id,
          action: 'HOSPITAL_CREATED',
          entityType: 'Hospital',
          entityId: hospital.id,
          metadata: {
            registrationNumber: hospital.registrationNumber,
            ownerUserId: ownerUser.id,
            careUnitCount: careUnits.length,
          },
        },
        tx,
      );

      return { hospital, owner, otp, careUnits };
    });

    return {
      hospital: toHospitalResponseDto(result.hospital),
      owner: toStaffResponseDto(result.owner),
      ...(result.otp ? { otp: result.otp } : {}),
      careUnits: result.careUnits.map((unit) =>
        toCareUnitResponseDto(unit, [], {
          effectiveAvailableBeds: unit.availableBeds,
          activeHolds: 0,
          suggestedStatus: unit.status,
          isStale: false,
        }),
      ),
    };
  }

  async update(
    actor: AuthUser,
    id: string,
    dto: UpdateHospitalRequestDto,
  ): Promise<HospitalResponseDto> {
    const hospital = await this.hospitalRepository.findById(id);
    if (!hospital) {
      throw new AppException(
        ErrorCode.COMMON_NOT_FOUND,
        'Hospital not found.',
        HttpStatus.NOT_FOUND,
      );
    }

    if (
      dto.registrationNumber &&
      dto.registrationNumber !== hospital.registrationNumber &&
      (await this.hospitalRepository.findByRegistrationNumber(
        dto.registrationNumber,
      ))
    ) {
      throw this.conflict(
        'This hospital registration number is already in use.',
      );
    }

    const updated = await this.transactionService.run(async (tx) => {
      const result = await this.hospitalRepository.update(
        id,
        {
          ...(dto.name !== undefined ? { name: dto.name } : {}),
          ...(dto.type !== undefined ? { type: dto.type } : {}),
          ...(dto.registrationNumber !== undefined
            ? { registrationNumber: dto.registrationNumber }
            : {}),
          ...(dto.address !== undefined ? { address: dto.address } : {}),
          ...(dto.city !== undefined ? { city: dto.city } : {}),
          ...(dto.district !== undefined ? { district: dto.district } : {}),
          ...(dto.division !== undefined ? { division: dto.division } : {}),
          ...(dto.latitude !== undefined ? { latitude: dto.latitude } : {}),
          ...(dto.longitude !== undefined ? { longitude: dto.longitude } : {}),
          ...(dto.phone !== undefined ? { phone: dto.phone } : {}),
          ...(dto.emergencyPhone !== undefined
            ? { emergencyPhone: dto.emergencyPhone }
            : {}),
          ...(dto.email !== undefined ? { email: dto.email } : {}),
          ...(dto.supportingDocuments !== undefined
            ? { supportingDocuments: dto.supportingDocuments }
            : {}),
          ...(dto.allowQueuing !== undefined
            ? { allowQueuing: dto.allowQueuing }
            : {}),
        },
        tx,
      );

      await this.adminUserRepository.createAuditLog(
        {
          actorId: actor.id,
          action: 'HOSPITAL_UPDATED',
          entityType: 'Hospital',
          entityId: id,
          metadata: {
            registrationNumber: result.registrationNumber,
            fields: Object.keys(dto),
          },
        },
        tx,
      );

      return result;
    });

    return toHospitalResponseDto(updated);
  }

  /** Field-level checks that need the whole list, reported with the unit index. */
  private validateCareUnits(units?: AdminHospitalCareUnitDto[]): void {
    if (!units || units.length === 0) return;

    const details: { field: string; constraints: string[] }[] = [];
    const names = new Map<string, number>();

    units.forEach((unit, index) => {
      if (unit.availableBeds > unit.totalBeds) {
        details.push({
          field: `careUnits.${index}.availableBeds`,
          constraints: ['Available beds cannot exceed total beds.'],
        });
      }
      const key = unit.name.trim().toLowerCase();
      const firstIndex = names.get(key);
      if (firstIndex !== undefined) {
        details.push({
          field: `careUnits.${index}.name`,
          constraints: [
            `Care unit names must be unique within the hospital (duplicate of unit ${firstIndex + 1}).`,
          ],
        });
      } else {
        names.set(key, index);
      }
    });

    if (details.length > 0) {
      throw new AppException(
        ErrorCode.VALIDATION_ERROR,
        'Validation failed',
        HttpStatus.BAD_REQUEST,
        details,
      );
    }
  }

  private conflict(message: string): AppException {
    return new AppException(
      ErrorCode.COMMON_CONFLICT,
      message,
      HttpStatus.CONFLICT,
    );
  }
}

import { HttpStatus, Injectable } from "@nestjs/common";
import {
  HospitalStaffRole,
  HospitalStatus,
  OtpPurpose,
  UserRole,
} from "@prisma/client";
import { buildPaginationMeta } from "../../../common/dtos/pagination-meta.dto";
import type { PaginationMetaDto } from "../../../common/dtos/pagination-meta.dto";
import { ErrorCode } from "../../../common/enums/error-code.enum";
import { AppException } from "../../../common/exceptions/app.exception";
import type { AuthUser } from "../../../common/types/auth-user.type";
import { normalizePhone } from "../../../common/utils/phone.util";
import { TransactionService } from "../../../shared/database/transaction.service";
import { OtpService } from "../../auth/services/otp.service";
import type { CreatedStaffResponseDto } from "../dtos/response/created-staff.response.dto";
import type { StaffResponseDto } from "../dtos/response/hospital-staff.response.dto";
import type { HospitalResponseDto } from "../dtos/response/hospital.response.dto";
import type { ListHospitalsQueryDto } from "../dtos/request/list-hospitals.query.dto";
import type { RegisterHospitalRequestDto } from "../dtos/request/register-hospital.request.dto";
import {
  HospitalReviewDecision,
  type ReviewHospitalRequestDto,
} from "../dtos/request/review-hospital.request.dto";
import type { UpdateHospitalRequestDto } from "../dtos/request/update-hospital.request.dto";
import type { CreateHospitalStaffRequestDto } from "../dtos/request/hospital-staff.request.dto";
import type { UpdateHospitalStaffRequestDto } from "../dtos/request/hospital-staff.request.dto";
import { toHospitalResponseDto } from "../mappers/hospital.mapper";
import { toStaffResponseDto } from "../mappers/hospital-staff.mapper";
import type { HospitalModel } from "../models/hospital.model";
import type { HospitalStaffModel } from "../models/hospital-staff.model";
import { HospitalRepository } from "../repositories/hospital.repository";
import { HospitalStaffRepository } from "../repositories/hospital-staff.repository";
import { HospitalAccessService } from "./hospital-access.service";

export interface HospitalPage {
  items: HospitalResponseDto[];
  meta: PaginationMetaDto;
}

@Injectable()
export class HospitalService {
  constructor(
    private readonly hospitalRepository: HospitalRepository,
    private readonly hospitalStaffRepository: HospitalStaffRepository,
    private readonly hospitalAccessService: HospitalAccessService,
    private readonly otpService: OtpService,
    private readonly transactionService: TransactionService,
  ) {}

  async register(
    userId: string,
    dto: RegisterHospitalRequestDto,
  ): Promise<HospitalResponseDto> {
    const user = await this.hospitalStaffRepository.findUserById(userId);
    if (!user) {
      throw this.notFound("User not found.");
    }
    if (!user.isActive) {
      throw new AppException(
        ErrorCode.AUTH_ACCOUNT_INACTIVE,
        "This account is disabled. Contact support.",
        HttpStatus.FORBIDDEN,
      );
    }
    if (!user.phoneVerifiedAt) {
      throw new AppException(
        ErrorCode.HOSPITAL_PHONE_UNVERIFIED,
        "Verify your phone number before registering a hospital.",
        HttpStatus.FORBIDDEN,
      );
    }
    if (user.role === UserRole.PLATFORM_ADMIN) {
      throw this.conflict("A platform administrator cannot own a hospital.");
    }
    if (await this.hospitalStaffRepository.findActiveByUserId(userId)) {
      throw this.conflict(
        "This account already belongs to an active hospital.",
      );
    }
    if (
      await this.hospitalRepository.findByRegistrationNumber(
        dto.registrationNumber,
      )
    ) {
      throw this.conflict(
        "This hospital registration number is already in use.",
      );
    }

    const hospital = await this.transactionService.run(async (tx) => {
      const created = await this.hospitalRepository.create(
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
        },
        tx,
      );
      await this.hospitalStaffRepository.create(
        { hospitalId: created.id, userId, role: HospitalStaffRole.ADMIN },
        tx,
      );
      if (user.role !== UserRole.HOSPITAL_ADMIN) {
        await this.hospitalStaffRepository.updateUserRole(
          userId,
          UserRole.HOSPITAL_ADMIN,
          tx,
        );
      }
      return created;
    });

    return toHospitalResponseDto(hospital);
  }

  async listForAdmin(query: ListHospitalsQueryDto): Promise<HospitalPage> {
    const { items, total } = await this.hospitalRepository.list({
      page: query.page,
      limit: query.limit,
      status: query.status,
      type: query.type,
      search: query.search,
      city: query.city,
      reviewRequired:
        query.reviewRequired === undefined
          ? undefined
          : query.reviewRequired === "true",
    });
    return {
      items: items.map(toHospitalResponseDto),
      meta: buildPaginationMeta(total, query.page, query.limit),
    };
  }

  async listCities(): Promise<string[]> {
    return this.hospitalRepository.listCities();
  }

  async getMine(user: AuthUser): Promise<HospitalResponseDto> {
    const access = await this.hospitalAccessService.requireMembership(user.id);
    return toHospitalResponseDto(access.hospital);
  }

  async get(id: string, user: AuthUser): Promise<HospitalResponseDto> {
    if (user.role === UserRole.PLATFORM_ADMIN) {
      const hospital = await this.hospitalRepository.findById(id);
      if (!hospital) throw this.notFound("Hospital not found.");
      return toHospitalResponseDto(hospital);
    }
    const access = await this.hospitalAccessService.requireStaffAccess(
      user.id,
      id,
    );
    return toHospitalResponseDto(access.hospital);
  }

  async update(
    id: string,
    user: AuthUser,
    dto: UpdateHospitalRequestDto,
  ): Promise<HospitalResponseDto> {
    const access = await this.hospitalAccessService.requireAdminAccess(
      user.id,
      id,
    );
    const current = access.hospital;

    if (
      dto.registrationNumber &&
      dto.registrationNumber !== current.registrationNumber &&
      (await this.hospitalRepository.findByRegistrationNumber(
        dto.registrationNumber,
      ))
    ) {
      throw this.conflict(
        "This hospital registration number is already in use.",
      );
    }

    const needsReview =
      this.changed(dto.name, current.name) ||
      this.changed(dto.registrationNumber, current.registrationNumber) ||
      this.changed(dto.address, current.address) ||
      this.changed(dto.city, current.city) ||
      this.changed(dto.district, current.district) ||
      this.changed(dto.division, current.division) ||
      this.changed(dto.latitude, current.latitude) ||
      this.changed(dto.longitude, current.longitude);

    const updated = await this.hospitalRepository.update(id, {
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
      ...(needsReview ? { profileReviewRequired: true } : {}),
    });
    return toHospitalResponseDto(updated);
  }

  async review(
    id: string,
    adminUserId: string,
    dto: ReviewHospitalRequestDto,
  ): Promise<HospitalResponseDto> {
    const hospital = await this.hospitalRepository.findById(id);
    if (!hospital) throw this.notFound("Hospital not found.");

    const reason = dto.reason?.trim() || null;
    if (dto.decision === HospitalReviewDecision.REJECT && !reason) {
      throw new AppException(
        ErrorCode.VALIDATION_ERROR,
        "Validation failed",
        HttpStatus.BAD_REQUEST,
        [{ field: "reason", constraints: ["A rejection reason is required."] }],
      );
    }

    const status =
      dto.decision === HospitalReviewDecision.APPROVE
        ? HospitalStatus.VERIFIED
        : dto.decision === HospitalReviewDecision.REJECT
          ? HospitalStatus.REJECTED
          : HospitalStatus.SUSPENDED;

    const updated = await this.hospitalRepository.update(id, {
      status,
      rejectionReason:
        dto.decision === HospitalReviewDecision.APPROVE ? null : reason,
      profileReviewRequired: false,
      reviewedById: adminUserId,
      reviewedAt: new Date(),
    });
    return toHospitalResponseDto(updated);
  }

  async listStaff(
    hospitalId: string,
    user: AuthUser,
  ): Promise<StaffResponseDto[]> {
    await this.hospitalAccessService.requireAdminAccess(user.id, hospitalId);
    const staff = await this.hospitalStaffRepository.listByHospital(hospitalId);
    return staff.map(toStaffResponseDto);
  }

  async createStaff(
    hospitalId: string,
    adminUser: AuthUser,
    dto: CreateHospitalStaffRequestDto,
  ): Promise<CreatedStaffResponseDto> {
    const access = await this.hospitalAccessService.requireAdminAccess(
      adminUser.id,
      hospitalId,
    );
    this.hospitalAccessService.assertOperational(access.hospital);

    const phone = normalizePhone(dto.phone);
    const email = dto.email ?? null;
    const role =
      dto.role === "ADMIN" ? UserRole.HOSPITAL_ADMIN : UserRole.HOSPITAL_STAFF;
    const staffRole =
      dto.role === "ADMIN"
        ? HospitalStaffRole.ADMIN
        : HospitalStaffRole.COORDINATOR;

    const existingUser =
      await this.hospitalStaffRepository.findUserByPhone(phone);
    if (existingUser) {
      if (!existingUser.isActive) {
        throw new AppException(
          ErrorCode.AUTH_ACCOUNT_INACTIVE,
          "A disabled account already uses this phone number.",
          HttpStatus.CONFLICT,
        );
      }
      if (
        existingUser.role !== UserRole.PUBLIC &&
        existingUser.role !== UserRole.HOSPITAL_STAFF &&
        existingUser.role !== UserRole.HOSPITAL_ADMIN
      ) {
        throw this.conflict("This account cannot be added as hospital staff.");
      }
      const existingMembership =
        await this.hospitalStaffRepository.findActiveByUserId(existingUser.id);
      if (existingMembership) {
        throw this.conflict(
          "This account already belongs to an active hospital.",
        );
      }
    } else if (
      email &&
      (await this.hospitalStaffRepository.findUserByEmail(email))
    ) {
      throw this.conflict("This email address is already registered.");
    }

    const result = await this.transactionService.run(async (tx) => {
      const staffUser = existingUser
        ? existingUser.role === role
          ? existingUser
          : await this.hospitalStaffRepository.updateUserRole(
              existingUser.id,
              role,
              tx,
            )
        : await this.hospitalStaffRepository.createUser(
            {
              role,
              fullName: dto.fullName,
              phone,
              email,
              preferredLocale: dto.preferredLocale ?? "en",
            },
            tx,
          );

      const created = await this.hospitalStaffRepository.create(
        { hospitalId, userId: staffUser.id, role: staffRole },
        tx,
      );

      if (staffUser.phoneVerifiedAt) {
        return { staff: created, otp: undefined };
      }
      const issued = await this.otpService.issue(
        staffUser.id,
        staffUser.phone,
        OtpPurpose.REGISTER,
        tx,
      );
      return {
        staff: created,
        otp: {
          target: issued.otp.target,
          purpose: issued.otp.purpose,
          expiresAt: issued.otp.expiresAt,
          ...(issued.devCode ? { devCode: issued.devCode } : {}),
        },
      };
    });

    return {
      staff: toStaffResponseDto(result.staff),
      ...(result.otp ? { otp: result.otp } : {}),
    };
  }

  async updateStaff(
    hospitalId: string,
    staffId: string,
    adminUser: AuthUser,
    dto: UpdateHospitalStaffRequestDto,
  ): Promise<StaffResponseDto> {
    if (dto.role === undefined && dto.isActive === undefined) {
      throw new AppException(
        ErrorCode.VALIDATION_ERROR,
        "Validation failed",
        HttpStatus.BAD_REQUEST,
        [{ field: "role", constraints: ["Provide role or isActive."] }],
      );
    }
    await this.hospitalAccessService.requireAdminAccess(
      adminUser.id,
      hospitalId,
    );

    const target = await this.hospitalStaffRepository.findById(
      hospitalId,
      staffId,
    );
    if (!target) throw this.notFound("Staff member not found.");

    if (target.userId === adminUser.id && dto.isActive === false) {
      throw this.conflict("You cannot deactivate your own staff account.");
    }

    const losesAdmin =
      target.role === HospitalStaffRole.ADMIN &&
      target.isActive &&
      (dto.isActive === false ||
        (dto.role !== undefined && dto.role !== HospitalStaffRole.ADMIN));
    if (
      losesAdmin &&
      (await this.hospitalStaffRepository.countActiveAdmins(hospitalId)) <= 1
    ) {
      throw this.conflict(
        "A hospital must keep at least one active administrator.",
      );
    }

    const role = dto.role;
    const updated = await this.transactionService.run(async (tx) => {
      if (role !== undefined) {
        await this.hospitalStaffRepository.updateUserRole(
          target.userId,
          role === HospitalStaffRole.ADMIN
            ? UserRole.HOSPITAL_ADMIN
            : UserRole.HOSPITAL_STAFF,
          tx,
        );
      }
      return this.hospitalStaffRepository.update(
        target.id,
        {
          ...(role !== undefined ? { role } : {}),
          ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
        },
        tx,
      );
    });
    return toStaffResponseDto(updated);
  }

  private changed<T>(next: T | undefined, current: T | null): boolean {
    return next !== undefined && next !== current;
  }

  private notFound(message: string): AppException {
    return new AppException(
      ErrorCode.COMMON_NOT_FOUND,
      message,
      HttpStatus.NOT_FOUND,
    );
  }

  private conflict(message: string): AppException {
    return new AppException(
      ErrorCode.COMMON_CONFLICT,
      message,
      HttpStatus.CONFLICT,
    );
  }
}

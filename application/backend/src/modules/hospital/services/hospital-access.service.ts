import { HttpStatus, Injectable } from '@nestjs/common';
import type { HospitalStatus } from '@prisma/client';
import { ErrorCode } from '../../../common/enums/error-code.enum';
import { AppException } from '../../../common/exceptions/app.exception';
import type { HospitalModel } from '../models/hospital.model';
import type { HospitalStaffWithHospitalModel } from '../models/hospital-staff.model';
import { HospitalStaffRepository } from '../repositories/hospital-staff.repository';

export interface HospitalAccess {
  staff: HospitalStaffWithHospitalModel;
  hospital: HospitalModel;
}

/** Resolves the caller's hospital and enforces tenant boundaries (BR-2). */
@Injectable()
export class HospitalAccessService {
  constructor(private readonly hospitalStaffRepository: HospitalStaffRepository) {}

  async requireMembership(userId: string): Promise<HospitalAccess> {
    const membership = await this.hospitalStaffRepository.findActiveByUserId(userId);
    if (!membership) {
      throw new AppException(
        ErrorCode.HOSPITAL_SCOPE_FORBIDDEN,
        'No active hospital membership was found for this account.',
        HttpStatus.FORBIDDEN,
      );
    }
    this.assertUserActive(membership);
    return { staff: membership, hospital: membership.hospital };
  }

  async requireStaffAccess(userId: string, hospitalId: string): Promise<HospitalAccess> {
    const access = await this.requireMembership(userId);
    if (access.hospital.id !== hospitalId) {
      throw new AppException(
        ErrorCode.HOSPITAL_SCOPE_FORBIDDEN,
        'You can only access your own hospital.',
        HttpStatus.FORBIDDEN,
      );
    }
    return access;
  }

  async requireAdminAccess(userId: string, hospitalId: string): Promise<HospitalAccess> {
    const access = await this.requireStaffAccess(userId, hospitalId);
    if (access.staff.role !== 'ADMIN') {
      throw new AppException(
        ErrorCode.AUTH_FORBIDDEN,
        'Hospital administrator access is required.',
        HttpStatus.FORBIDDEN,
      );
    }
    return access;
  }

  /** Pending hospitals may prepare units; rejected or suspended ones may not. */
  assertOperational(hospital: HospitalModel): void {
    const blockedStatuses: HospitalStatus[] = ['REJECTED', 'SUSPENDED'];
    if (!hospital.isActive || blockedStatuses.includes(hospital.status)) {
      throw new AppException(
        ErrorCode.HOSPITAL_OPERATION_BLOCKED,
        'This hospital cannot make changes in its current state.',
        HttpStatus.FORBIDDEN,
      );
    }
  }

  private assertUserActive(membership: HospitalStaffWithHospitalModel): void {
    if (!membership.isActive) {
      throw new AppException(
        ErrorCode.HOSPITAL_STAFF_INACTIVE,
        'This hospital staff account is inactive.',
        HttpStatus.FORBIDDEN,
      );
    }
    if (!membership.user.isActive) {
      throw new AppException(
        ErrorCode.AUTH_ACCOUNT_INACTIVE,
        'This account is disabled. Contact support.',
        HttpStatus.FORBIDDEN,
      );
    }
    if (!membership.user.phoneVerifiedAt) {
      throw new AppException(
        ErrorCode.HOSPITAL_PHONE_UNVERIFIED,
        'Verify this staff phone number before using hospital features.',
        HttpStatus.FORBIDDEN,
      );
    }
  }
}

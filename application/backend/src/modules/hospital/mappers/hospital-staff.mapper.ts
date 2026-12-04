import type { HospitalStaff, User } from '@prisma/client';
import type { StaffResponseDto } from '../dtos/response/hospital-staff.response.dto';
import type { HospitalStaffModel, StaffUserModel } from '../models/hospital-staff.model';

type StaffRecord = HospitalStaff & { user: User };

export function toStaffUserModel(record: User): StaffUserModel {
  return {
    id: record.id,
    role: record.role,
    fullName: record.fullName,
    phone: record.phone,
    email: record.email,
    phoneVerifiedAt: record.phoneVerifiedAt,
    emailVerifiedAt: record.emailVerifiedAt,
    isActive: record.isActive,
  };
}

export function toHospitalStaffModel(record: StaffRecord): HospitalStaffModel {
  return {
    id: record.id,
    hospitalId: record.hospitalId,
    userId: record.userId,
    role: record.role,
    isActive: record.isActive,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
    user: toStaffUserModel(record.user),
  };
}

export function toStaffResponseDto(model: HospitalStaffModel): StaffResponseDto {
  return {
    id: model.id,
    hospitalId: model.hospitalId,
    userId: model.userId,
    role: model.role,
    isActive: model.isActive,
    fullName: model.user.fullName,
    phone: model.user.phone,
    email: model.user.email,
    phoneVerified: model.user.phoneVerifiedAt !== null,
    userActive: model.user.isActive,
    createdAt: model.createdAt,
    updatedAt: model.updatedAt,
  };
}

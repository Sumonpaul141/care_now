import { Injectable } from '@nestjs/common';
import { Prisma, type UserRole } from '@prisma/client';
import { PrismaService } from '../../../shared/database/prisma.service';
import type { DbClient } from '../../../shared/database/database.types';
import { toHospitalModel } from '../mappers/hospital.mapper';
import {
  toHospitalStaffModel,
  toStaffUserModel,
} from '../mappers/hospital-staff.mapper';
import type {
  CreateHospitalStaffInput,
  CreateStaffUserInput,
  HospitalStaffModel,
  HospitalStaffWithHospitalModel,
  StaffUserModel,
} from '../models/hospital-staff.model';

const withUser = { user: true } satisfies Prisma.HospitalStaffInclude;
const withUserAndHospital = {
  user: true,
  hospital: true,
} satisfies Prisma.HospitalStaffInclude;

@Injectable()
export class HospitalStaffRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findActiveByUserId(
    userId: string,
    db: DbClient = this.prisma,
  ): Promise<HospitalStaffWithHospitalModel | null> {
    const record = await db.hospitalStaff.findFirst({
      where: { userId, isActive: true },
      include: withUserAndHospital,
      orderBy: { createdAt: 'asc' },
    });
    if (!record) return null;
    return {
      ...toHospitalStaffModel(record),
      hospital: toHospitalModel(record.hospital),
    };
  }

  async findByHospitalAndUser(
    hospitalId: string,
    userId: string,
    db: DbClient = this.prisma,
  ): Promise<HospitalStaffModel | null> {
    const record = await db.hospitalStaff.findUnique({
      where: { hospitalId_userId: { hospitalId, userId } },
      include: withUser,
    });
    return record ? toHospitalStaffModel(record) : null;
  }

  async findById(
    hospitalId: string,
    id: string,
    db: DbClient = this.prisma,
  ): Promise<HospitalStaffModel | null> {
    const record = await db.hospitalStaff.findFirst({
      where: { id, hospitalId },
      include: withUser,
    });
    return record ? toHospitalStaffModel(record) : null;
  }

  async listByHospital(
    hospitalId: string,
    db: DbClient = this.prisma,
  ): Promise<HospitalStaffModel[]> {
    const records = await db.hospitalStaff.findMany({
      where: { hospitalId },
      include: withUser,
      orderBy: [{ role: 'asc' }, { createdAt: 'asc' }],
    });
    return records.map(toHospitalStaffModel);
  }

  async create(
    input: CreateHospitalStaffInput,
    db: DbClient = this.prisma,
  ): Promise<HospitalStaffModel> {
    const record = await db.hospitalStaff.create({
      data: input,
      include: withUser,
    });
    return toHospitalStaffModel(record);
  }

  async update(
    id: string,
    input: { role?: HospitalStaffModel['role']; isActive?: boolean },
    db: DbClient = this.prisma,
  ): Promise<HospitalStaffModel> {
    const record = await db.hospitalStaff.update({
      where: { id },
      data: {
        ...(input.role !== undefined ? { role: input.role } : {}),
        ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
      },
      include: withUser,
    });
    return toHospitalStaffModel(record);
  }

  countActiveAdmins(hospitalId: string, db: DbClient = this.prisma): Promise<number> {
    return db.hospitalStaff.count({
      where: { hospitalId, role: 'ADMIN', isActive: true, user: { isActive: true } },
    });
  }

  async findUserById(id: string, db: DbClient = this.prisma): Promise<StaffUserModel | null> {
    const record = await db.user.findUnique({ where: { id } });
    return record ? toStaffUserModel(record) : null;
  }

  async findUserByPhone(
    phone: string,
    db: DbClient = this.prisma,
  ): Promise<StaffUserModel | null> {
    const record = await db.user.findUnique({ where: { phone } });
    return record ? toStaffUserModel(record) : null;
  }

  async findUserByEmail(
    email: string,
    db: DbClient = this.prisma,
  ): Promise<StaffUserModel | null> {
    const record = await db.user.findUnique({ where: { email: email.toLowerCase() } });
    return record ? toStaffUserModel(record) : null;
  }

  async createUser(
    input: CreateStaffUserInput,
    db: DbClient = this.prisma,
  ): Promise<StaffUserModel> {
    const record = await db.user.create({
      data: {
        role: input.role,
        fullName: input.fullName,
        phone: input.phone,
        email: input.email,
        preferredLocale: input.preferredLocale,
      },
    });
    return toStaffUserModel(record);
  }

  async updateUserRole(
    id: string,
    role: UserRole,
    db: DbClient = this.prisma,
  ): Promise<StaffUserModel> {
    const record = await db.user.update({ where: { id }, data: { role } });
    return toStaffUserModel(record);
  }
}

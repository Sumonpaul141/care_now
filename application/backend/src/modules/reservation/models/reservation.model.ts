import type {
  Gender,
  ReservationStatus,
  Urgency,
} from '@prisma/client';

export interface PatientModel {
  id: string;
  fullName: string;
  dateOfBirth: Date | null;
  ageYears: number | null;
  gender: Gender;
  contactPhone: string;
  guardianName: string | null;
  guardianPhone: string | null;
  conditionNotes: string | null;
}

export interface ReservationEventModel {
  id: string;
  fromStatus: ReservationStatus | null;
  toStatus: ReservationStatus;
  actorId: string | null;
  reason: string | null;
  createdAt: Date;
}

export interface ReservationModel {
  id: string;
  referenceCode: string;
  careUnitId: string;
  careUnitName: string;
  hospitalId: string;
  hospitalName: string;
  requesterId: string;
  isVerifiedDoctor: boolean;
  patient: PatientModel;
  status: ReservationStatus;
  urgency: Urgency;
  isDoctorReferral: boolean;
  diagnosis: string | null;
  referralNote: string | null;
  priorityScore: number;
  priorityBreakdown: {
    verifiedDoctor: number;
    urgency: number;
    waiting: number;
  };
  holdExpiresAt: Date | null;
  confirmedAt: Date | null;
  rejectionReason: string | null;
  cancellationReason: string | null;
  createdAt: Date;
  updatedAt: Date;
  events: ReservationEventModel[];
}

export const TRANSITIONS: Record<ReservationStatus, ReservationStatus[]> = {
  REQUESTED: ['HELD', 'CONFIRMED', 'REJECTED', 'CANCELLED', 'EXPIRED'],
  HELD: ['CONFIRMED', 'REJECTED', 'CANCELLED', 'EXPIRED'],
  CONFIRMED: ['ADMITTED', 'NO_SHOW', 'CANCELLED', 'EXPIRED'],
  REJECTED: [],
  CANCELLED: [],
  EXPIRED: [],
  ADMITTED: [],
  NO_SHOW: [],
};

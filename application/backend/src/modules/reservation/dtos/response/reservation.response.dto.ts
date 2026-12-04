import type {
  Gender,
  ReservationStatus,
  Urgency,
} from '@prisma/client';

export interface ReservationEventResponseDto {
  id: string;
  fromStatus: ReservationStatus | null;
  toStatus: ReservationStatus;
  actorId: string | null;
  reason: string | null;
  createdAt: Date;
}

export interface ReservationPatientResponseDto {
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

export interface ReservationResponseDto {
  id: string;
  referenceCode: string;
  careUnitId: string;
  careUnitName: string;
  hospitalId: string;
  hospitalName: string;
  isVerifiedDoctor: boolean;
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
  patient: ReservationPatientResponseDto;
  events: ReservationEventResponseDto[];
}

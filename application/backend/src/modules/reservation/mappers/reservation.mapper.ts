import type { Patient, ReservationEvent } from '@prisma/client';
import type { ReservationRecord } from '../repositories/reservation.repository';
import type {
  PatientModel,
  ReservationEventModel,
  ReservationModel,
} from '../models/reservation.model';
import type {
  ReservationEventResponseDto,
  ReservationPatientResponseDto,
  ReservationResponseDto,
} from '../dtos/response/reservation.response.dto';

export function toReservationModel(
  record: ReservationRecord,
  isVerifiedDoctor: boolean,
  priorityScore: number,
  priorityBreakdown: { verifiedDoctor: number; urgency: number; waiting: number },
): ReservationModel {
  return {
    id: record.id,
    referenceCode: record.referenceCode,
    careUnitId: record.careUnitId,
    careUnitName: record.careUnit.name,
    hospitalId: record.careUnit.hospitalId,
    hospitalName: record.careUnit.hospital.name,
    requesterId: record.requesterId,
    isVerifiedDoctor,
    patient: toPatientModel(record.patient),
    status: record.status,
    urgency: record.urgency,
    isDoctorReferral: record.isDoctorReferral,
    diagnosis: record.diagnosis,
    referralNote: record.referralNote,
    priorityScore,
    priorityBreakdown,
    holdExpiresAt: record.holdExpiresAt,
    confirmedAt: record.confirmedAt,
    rejectionReason: record.rejectionReason,
    cancellationReason: record.cancellationReason,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
    events: record.events.map(toEventModel),
  };
}

function toPatientModel(record: Patient): PatientModel {
  return {
    id: record.id,
    fullName: record.fullName,
    dateOfBirth: record.dateOfBirth,
    ageYears: record.ageYears,
    gender: record.gender,
    contactPhone: record.contactPhone,
    guardianName: record.guardianName,
    guardianPhone: record.guardianPhone,
    conditionNotes: record.conditionNotes,
  };
}

function toEventModel(record: ReservationEvent): ReservationEventModel {
  return {
    id: record.id,
    fromStatus: record.fromStatus,
    toStatus: record.toStatus,
    actorId: record.actorId,
    reason: record.reason,
    createdAt: record.createdAt,
  };
}

export function toReservationResponseDto(
  model: ReservationModel,
): ReservationResponseDto {
  const patient: ReservationPatientResponseDto = {
    id: model.patient.id,
    fullName: model.patient.fullName,
    dateOfBirth: model.patient.dateOfBirth,
    ageYears: model.patient.ageYears,
    gender: model.patient.gender,
    contactPhone: model.patient.contactPhone,
    guardianName: model.patient.guardianName,
    guardianPhone: model.patient.guardianPhone,
    conditionNotes: model.patient.conditionNotes,
  };
  const events: ReservationEventResponseDto[] = model.events.map((event) => ({
    id: event.id,
    fromStatus: event.fromStatus,
    toStatus: event.toStatus,
    actorId: event.actorId,
    reason: event.reason,
    createdAt: event.createdAt,
  }));
  return {
    id: model.id,
    referenceCode: model.referenceCode,
    careUnitId: model.careUnitId,
    careUnitName: model.careUnitName,
    hospitalId: model.hospitalId,
    hospitalName: model.hospitalName,
    isVerifiedDoctor: model.isVerifiedDoctor,
    status: model.status,
    urgency: model.urgency,
    isDoctorReferral: model.isDoctorReferral,
    diagnosis: model.diagnosis,
    referralNote: model.referralNote,
    priorityScore: model.priorityScore,
    priorityBreakdown: model.priorityBreakdown,
    holdExpiresAt: model.holdExpiresAt,
    confirmedAt: model.confirmedAt,
    rejectionReason: model.rejectionReason,
    cancellationReason: model.cancellationReason,
    createdAt: model.createdAt,
    updatedAt: model.updatedAt,
    patient,
    events,
  };
}

import { ApiError } from '@/common/api/api-error';
import type { Dictionary } from '@/common/i18n/config';

/** True when the signed-in user has no active hospital membership. */
export function isHospitalNoMembership(error: unknown): boolean {
  // The roles guard rejects roles without a hospital at `/hospitals/me`,
  // while a hospital role without a membership gets HOSPITAL_SCOPE_FORBIDDEN.
  return (
    error instanceof ApiError &&
    (error.code === 'HOSPITAL_SCOPE_FORBIDDEN' || error.code === 'AUTH_FORBIDDEN')
  );
}

/** Maps hospital-related API error codes onto localized copy. */
export function hospitalErrorMessage(error: unknown, dictionary: Dictionary): string {
  if (!(error instanceof ApiError)) return dictionary.hospital.errors.generic;

  switch (error.code) {
    case 'HOSPITAL_SCOPE_FORBIDDEN':
      return dictionary.hospital.errors.scopeForbidden;
    case 'HOSPITAL_PHONE_UNVERIFIED':
      return dictionary.hospital.errors.phoneUnverified;
    case 'HOSPITAL_STAFF_INACTIVE':
      return dictionary.hospital.errors.staffInactive;
    case 'HOSPITAL_OPERATION_BLOCKED':
      return dictionary.hospital.errors.operationBlocked;
    case 'CARE_UNIT_DEACTIVATION_BLOCKED':
      return error.message || dictionary.hospital.errors.operationBlocked;
    case 'COMMON_NOT_FOUND':
      return dictionary.hospital.errors.notFound;
    case 'AUTH_FORBIDDEN':
      return dictionary.hospital.errors.adminOnly;
    default:
      return error.message || dictionary.hospital.errors.generic;
  }
}

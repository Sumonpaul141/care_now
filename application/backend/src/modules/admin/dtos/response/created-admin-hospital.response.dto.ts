import type { StaffOtpDto } from '../../../hospital/dtos/response/created-staff.response.dto';
import type { StaffResponseDto } from '../../../hospital/dtos/response/hospital-staff.response.dto';
import type { HospitalResponseDto } from '../../../hospital/dtos/response/hospital.response.dto';
import type { CareUnitResponseDto } from '../../../care-unit/dtos/response/care-unit.response.dto';

export interface CreatedAdminHospitalResponseDto {
  hospital: HospitalResponseDto;
  owner: StaffResponseDto;
  /** Present when the owner account still needs phone verification. */
  otp?: StaffOtpDto;
  careUnits: CareUnitResponseDto[];
}

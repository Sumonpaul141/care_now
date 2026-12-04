import type { OtpPurpose } from '@prisma/client';
import type { StaffResponseDto } from './hospital-staff.response.dto';

export interface StaffOtpDto {
  target: string;
  purpose: OtpPurpose;
  expiresAt: Date;
  /** Present only outside production until SMS delivery is wired. */
  devCode?: string;
}

export interface CreatedStaffResponseDto {
  staff: StaffResponseDto;
  otp?: StaffOtpDto;
}

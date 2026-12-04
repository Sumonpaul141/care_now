import { OtpPurpose } from '@prisma/client';
import { Transform } from 'class-transformer';
import { IsEnum, IsString, Length, Matches } from 'class-validator';
import { normalizePhone } from '../../../../common/utils/phone.util';
import { OTP_CODE_LENGTH } from '../../auth.constants';

export class VerifyOtpRequestDto {
  @Transform(({ value }) =>
    typeof value === 'string' && !value.includes('@') ? normalizePhone(value) : value,
  )
  @IsString()
  @Length(3, 160)
  target!: string;

  @IsEnum(OtpPurpose)
  purpose!: OtpPurpose;

  @IsString()
  @Matches(new RegExp(`^\\d{${OTP_CODE_LENGTH}}$`), {
    message: `code must be ${OTP_CODE_LENGTH} digits`,
  })
  code!: string;
}

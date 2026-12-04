import { OtpPurpose } from '@prisma/client';
import { Transform } from 'class-transformer';
import { IsEnum, IsString, Length } from 'class-validator';
import { normalizePhone } from '../../../../common/utils/phone.util';

export class RequestOtpRequestDto {
  @Transform(({ value }) =>
    typeof value === 'string' && !value.includes('@') ? normalizePhone(value) : value,
  )
  @IsString()
  @Length(3, 160)
  target!: string;

  @IsEnum(OtpPurpose)
  purpose!: OtpPurpose;
}

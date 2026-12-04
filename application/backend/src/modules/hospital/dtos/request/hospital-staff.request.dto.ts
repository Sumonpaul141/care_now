import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsEnum,
  IsIn,
  IsOptional,
  IsString,
  Length,
  Matches,
  MaxLength,
} from 'class-validator';
import { BANGLADESH_PHONE_PATTERN } from '../../../../common/constants/app.constants';
import { normalizePhone } from '../../../../common/utils/phone.util';

const trim = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

const phone = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? normalizePhone(value) : value;

export class CreateHospitalStaffRequestDto {
  @Transform(trim)
  @IsString()
  @Length(2, 120)
  fullName!: string;

  @Transform(phone)
  @IsString()
  @Matches(BANGLADESH_PHONE_PATTERN, {
    message: 'phone must be a valid +880 Bangladesh mobile number',
  })
  phone!: string;

  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsEmail()
  @MaxLength(160)
  email?: string;

  @IsEnum(['ADMIN', 'COORDINATOR'])
  role!: 'ADMIN' | 'COORDINATOR';

  @IsOptional()
  @IsIn(['en', 'bn'])
  preferredLocale?: 'en' | 'bn';
}

export class UpdateHospitalStaffRequestDto {
  @IsOptional()
  @IsEnum(['ADMIN', 'COORDINATOR'])
  role?: 'ADMIN' | 'COORDINATOR';

  @IsOptional()
  @IsIn([true, false])
  isActive?: boolean;
}

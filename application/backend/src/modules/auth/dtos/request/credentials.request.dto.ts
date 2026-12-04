import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsIn,
  IsOptional,
  IsString,
  Length,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import { BANGLADESH_PHONE_PATTERN } from '../../../../common/constants/app.constants';
import { normalizePhone } from '../../../../common/utils/phone.util';
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from '../../auth.constants';

export class LoginRequestDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @Length(3, 160)
  identifier!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(PASSWORD_MAX_LENGTH)
  password!: string;
}

export class RefreshRequestDto {
  @IsString()
  @MinLength(10)
  refreshToken!: string;
}

export class LogoutRequestDto {
  @IsString()
  @MinLength(10)
  refreshToken!: string;
}

export class UpdateProfileRequestDto {
  @IsOptional()
  @IsString()
  @Length(2, 120)
  fullName?: string;

  @IsOptional()
  @IsIn(['en', 'bn'])
  preferredLocale?: string;
}

export class RequestContactChangeRequestDto {
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? normalizePhone(value) : value))
  @IsString()
  @Matches(BANGLADESH_PHONE_PATTERN, {
    message: 'phone must be a valid +880 Bangladesh mobile number',
  })
  phone?: string;

  @IsOptional()
  @IsEmail()
  @MaxLength(160)
  email?: string;
}

export class ResetPasswordRequestDto {
  @IsString()
  @MinLength(10)
  resetToken!: string;

  @IsString()
  @MinLength(PASSWORD_MIN_LENGTH)
  @MaxLength(PASSWORD_MAX_LENGTH)
  newPassword!: string;
}

import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsEmail,
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  Length,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { BANGLADESH_PHONE_PATTERN } from '../../../../common/constants/app.constants';
import { normalizePhone } from '../../../../common/utils/phone.util';

const trim = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

const phone = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? normalizePhone(value) : value;

const lowerEmail = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim().toLowerCase() : value;

export class UpdateHospitalRequestDto {
  @IsOptional()
  @Transform(trim)
  @IsString()
  @Length(2, 160)
  name?: string;

  @IsOptional()
  @IsEnum(['GOVERNMENT', 'PRIVATE', 'SEMI_GOVERNMENT', 'CHARITY'])
  type?: 'GOVERNMENT' | 'PRIVATE' | 'SEMI_GOVERNMENT' | 'CHARITY';

  @IsOptional()
  @Transform(trim)
  @IsString()
  @Length(2, 80)
  registrationNumber?: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @Length(5, 500)
  address?: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @Length(2, 80)
  city?: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @Length(2, 80)
  district?: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @Length(2, 80)
  division?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 6 })
  @Min(-90)
  @Max(90)
  latitude?: number | null;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 6 })
  @Min(-180)
  @Max(180)
  longitude?: number | null;

  @IsOptional()
  @Transform(phone)
  @IsString()
  @Matches(BANGLADESH_PHONE_PATTERN, {
    message: 'phone must be a valid +880 Bangladesh mobile number',
  })
  phone?: string;

  @IsOptional()
  @Transform(phone)
  @IsString()
  @Matches(BANGLADESH_PHONE_PATTERN, {
    message: 'emergencyPhone must be a valid +880 Bangladesh mobile number',
  })
  emergencyPhone?: string;

  @IsOptional()
  @Transform(lowerEmail)
  @IsEmail()
  @MaxLength(160)
  email?: string | null;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10)
  @IsString({ each: true })
  @MaxLength(500, { each: true })
  supportingDocuments?: string[] | null;

  @IsOptional()
  @IsBoolean()
  allowQueuing?: boolean;
}

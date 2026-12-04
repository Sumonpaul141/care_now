import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsEmail,
  IsEnum,
  IsInt,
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

export class RegisterHospitalRequestDto {
  @Transform(trim)
  @IsString()
  @Length(2, 160)
  name!: string;

  @IsEnum(['GOVERNMENT', 'PRIVATE', 'SEMI_GOVERNMENT', 'CHARITY'])
  type!: 'GOVERNMENT' | 'PRIVATE' | 'SEMI_GOVERNMENT' | 'CHARITY';

  @Transform(trim)
  @IsString()
  @Length(2, 80)
  registrationNumber!: string;

  @Transform(trim)
  @IsString()
  @Length(5, 500)
  address!: string;

  @Transform(trim)
  @IsString()
  @Length(2, 80)
  city!: string;

  @Transform(trim)
  @IsString()
  @Length(2, 80)
  district!: string;

  @Transform(trim)
  @IsString()
  @Length(2, 80)
  division!: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 6 })
  @Min(-90)
  @Max(90)
  latitude?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 6 })
  @Min(-180)
  @Max(180)
  longitude?: number;

  @Transform(phone)
  @IsString()
  @Matches(BANGLADESH_PHONE_PATTERN, {
    message: 'phone must be a valid +880 Bangladesh mobile number',
  })
  phone!: string;

  @Transform(phone)
  @IsString()
  @Matches(BANGLADESH_PHONE_PATTERN, {
    message: 'emergencyPhone must be a valid +880 Bangladesh mobile number',
  })
  emergencyPhone!: string;

  @IsOptional()
  @Transform(lowerEmail)
  @IsEmail()
  @MaxLength(160)
  email?: string;

  /** Storage is deferred; URLs/paths are kept with the hospital record. */
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10)
  @IsString({ each: true })
  @MaxLength(500, { each: true })
  supportingDocuments?: string[];

  @IsOptional()
  @IsBoolean()
  allowQueuing?: boolean;
}

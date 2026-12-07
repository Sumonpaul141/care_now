import { CareUnitType } from '@prisma/client';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsEmail,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Length,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { BANGLADESH_PHONE_PATTERN } from '../../../../common/constants/app.constants';
import { normalizePhone } from '../../../../common/utils/phone.util';
import { RegisterHospitalRequestDto } from '../../../hospital/dtos/request/register-hospital.request.dto';

const trim = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

const phone = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? normalizePhone(value) : value;

const lowerEmail = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim().toLowerCase() : value;

/** Hospital administrator account created (or promoted) with the hospital. */
export class AdminHospitalOwnerDto {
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
  @Transform(lowerEmail)
  @IsEmail()
  @MaxLength(160)
  email?: string;

  @IsOptional()
  @IsEnum(['en', 'bn'])
  preferredLocale?: 'en' | 'bn';
}

/** Optional care unit drafted during hospital setup. */
export class AdminHospitalCareUnitDto {
  @Transform(trim)
  @IsString()
  @Length(2, 120)
  name!: string;

  @IsEnum(CareUnitType)
  type!: CareUnitType;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(80)
  floorBlock?: string;

  @IsInt()
  @Min(1)
  @Max(100000)
  totalBeds!: number;

  @IsInt()
  @Min(0)
  @Max(100000)
  availableBeds!: number;

  @IsInt()
  @Min(0)
  @Max(100000000)
  pricePerDayMinor!: number;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(5000)
  notes?: string;
}

export class CreateAdminHospitalRequestDto extends RegisterHospitalRequestDto {
  @ValidateNested()
  @Type(() => AdminHospitalOwnerDto)
  admin!: AdminHospitalOwnerDto;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @ValidateNested({ each: true })
  @Type(() => AdminHospitalCareUnitDto)
  careUnits?: AdminHospitalCareUnitDto[];
}

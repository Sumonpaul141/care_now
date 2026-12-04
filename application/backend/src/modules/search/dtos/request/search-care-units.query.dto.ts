import { CareUnitType, HospitalType } from '@prisma/client';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsEnum,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Max,
  Min,
} from 'class-validator';
import { MAX_PAGE_SIZE } from '../../../../common/constants/app.constants';

const trim = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

const csvToArray = ({ value }: { value: unknown }): unknown => {
  if (typeof value === 'string') {
    return value
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
  }
  if (Array.isArray(value)) {
    return value
      .flatMap((item) => (typeof item === 'string' ? item.split(',') : [item]))
      .map((item) => (typeof item === 'string' ? item.trim() : item))
      .filter(Boolean);
  }
  return value;
};

export class SearchCareUnitsQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(MAX_PAGE_SIZE)
  limit = 20;

  @IsOptional()
  @IsEnum(CareUnitType)
  unitType?: CareUnitType;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @Length(1, 80)
  city?: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @Length(1, 80)
  district?: string;

  /** Hospital name, unit name, or area text (FR-SR-10). */
  @IsOptional()
  @Transform(trim)
  @IsString()
  @Length(1, 160)
  search?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 6 })
  @Min(-90)
  @Max(90)
  lat?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 6 })
  @Min(-180)
  @Max(180)
  lng?: number;

  /** Requires lat and lng. Results beyond this radius are excluded. */
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 3 })
  @Min(1)
  @Max(1000)
  radiusKm?: number;

  @IsOptional()
  @Transform(csvToArray)
  @IsArray()
  @ArrayMaxSize(20)
  @IsUUID('4', { each: true })
  facilities?: string[];

  @IsOptional()
  @IsIn(['all', 'any'])
  facilityMode: 'all' | 'any' = 'all';

  @IsOptional()
  @IsIn(['AVAILABLE', 'LIMITED', 'FULL'])
  availability?: 'AVAILABLE' | 'LIMITED' | 'FULL';

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(100000000)
  priceMinMinor?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(100000000)
  priceMaxMinor?: number;

  @IsOptional()
  @IsEnum(HospitalType)
  hospitalType?: HospitalType;

  /** FR-SR-07: zero-effective units stay hidden unless explicitly requested. */
  @IsOptional()
  @IsIn(['true', 'false'])
  includeFull?: 'true' | 'false';

  @IsOptional()
  @IsIn(['distance', 'availability', 'updated'])
  sort?: 'distance' | 'availability' | 'updated';
}

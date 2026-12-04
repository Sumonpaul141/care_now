import { CareUnitType } from '@prisma/client';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

const trim = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

export class CareUnitFacilityItemDto {
  @IsUUID()
  facilityId!: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100000)
  quantity?: number;
}

export class CreateCareUnitRequestDto {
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

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => CareUnitFacilityItemDto)
  facilities?: CareUnitFacilityItemDto[];
}

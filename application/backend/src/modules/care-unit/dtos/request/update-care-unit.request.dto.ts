import { AvailabilityStatus, CareUnitType } from '@prisma/client';
import { Transform } from 'class-transformer';
import {
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Length,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

const trim = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

export class UpdateCareUnitRequestDto {
  @IsOptional()
  @Transform(trim)
  @IsString()
  @Length(2, 120)
  name?: string;

  @IsOptional()
  @IsEnum(CareUnitType)
  type?: CareUnitType;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(80)
  floorBlock?: string | null;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100000)
  totalBeds?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100000)
  availableBeds?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100000000)
  pricePerDayMinor?: number;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(5000)
  notes?: string | null;

  @IsOptional()
  @IsEnum(AvailabilityStatus)
  @IsIn([AvailabilityStatus.CLOSED], {
    message: 'Only CLOSED can be set manually; other statuses are calculated from bed counts.',
  })
  status?: AvailabilityStatus;
}

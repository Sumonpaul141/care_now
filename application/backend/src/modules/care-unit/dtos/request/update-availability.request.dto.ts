import { AvailabilityStatus } from '@prisma/client';
import { Transform } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

const trim = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

export class UpdateAvailabilityRequestDto {
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100000)
  availableBeds?: number;

  @IsOptional()
  @IsInt()
  @Min(-100000)
  @Max(100000)
  delta?: number;

  @IsOptional()
  @IsEnum(AvailabilityStatus)
  status?: AvailabilityStatus;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(500)
  note?: string;
}

import { CareUnitType } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Length,
  Max,
  Min,
} from 'class-validator';
import { MAX_PAGE_SIZE } from '../../../../common/constants/app.constants';

export class ListFacilitiesQueryDto {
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
  limit = 50;

  @IsOptional()
  @IsEnum(CareUnitType)
  unitType?: CareUnitType;

  @IsOptional()
  @Type(() => String)
  @IsString()
  @Length(1, 80)
  category?: string;

  @IsOptional()
  @Type(() => String)
  @IsString()
  @Length(1, 120)
  search?: string;
}

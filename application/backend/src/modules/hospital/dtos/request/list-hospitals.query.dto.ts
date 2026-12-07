import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Length, Max, Min } from 'class-validator';
import { MAX_PAGE_SIZE } from '../../../../common/constants/app.constants';
import type { HospitalType, HospitalStatus } from '@prisma/client';

export class ListHospitalsQueryDto {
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
  @IsIn(['PENDING', 'VERIFIED', 'REJECTED', 'SUSPENDED'])
  status?: HospitalStatus;

  @IsOptional()
  @IsIn(['GOVERNMENT', 'PRIVATE', 'SEMI_GOVERNMENT', 'CHARITY'])
  type?: HospitalType;

  @IsOptional()
  @Type(() => String)
  @IsString()
  @Length(1, 160)
  search?: string;

  @IsOptional()
  @Type(() => String)
  @IsString()
  @Length(1, 80)
  city?: string;

  @IsOptional()
  @IsIn(['true', 'false'])
  reviewRequired?: 'true' | 'false';
}

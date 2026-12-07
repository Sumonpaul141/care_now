import { Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Length,
  Max,
  Min,
} from 'class-validator';
import { MAX_PAGE_SIZE } from '../../../../common/constants/app.constants';
import type { UserRole } from '@prisma/client';

export type AdminUserStatusFilter = 'ACTIVE' | 'SUSPENDED';

export class ListAdminUsersQueryDto {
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
  @IsIn(['PUBLIC', 'DOCTOR', 'HOSPITAL_STAFF', 'HOSPITAL_ADMIN', 'PLATFORM_ADMIN'])
  role?: UserRole;

  @IsOptional()
  @IsIn(['ACTIVE', 'SUSPENDED'])
  status?: AdminUserStatusFilter;

  @IsOptional()
  @Type(() => String)
  @IsString()
  @Length(1, 160)
  search?: string;
}

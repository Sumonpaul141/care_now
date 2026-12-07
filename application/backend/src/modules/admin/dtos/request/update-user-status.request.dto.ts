import { Transform } from 'class-transformer';
import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';

export enum AdminUserStatusDecision {
  SUSPEND = 'SUSPEND',
  REACTIVATE = 'REACTIVATE',
}

export class UpdateUserStatusRequestDto {
  @IsEnum(AdminUserStatusDecision)
  decision!: AdminUserStatusDecision;

  /** Required on suspend; stored in the audit log, not on the user row. */
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(1000)
  reason?: string;
}

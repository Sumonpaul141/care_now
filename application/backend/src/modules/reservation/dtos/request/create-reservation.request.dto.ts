import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Length,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import { Gender, Urgency } from '@prisma/client';

export class PatientDto {
  @IsString()
  @Length(1, 120)
  fullName!: string;

  @IsOptional()
  @IsDateString()
  dateOfBirth?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(200)
  ageYears?: number;

  @IsEnum(Gender)
  gender!: Gender;

  @IsString()
  @Length(8, 20)
  contactPhone!: string;

  @IsOptional()
  @IsString()
  @Length(1, 120)
  guardianName?: string;

  @IsOptional()
  @IsString()
  @Length(8, 20)
  guardianPhone?: string;

  @IsOptional()
  @IsString()
  @Length(0, 2000)
  conditionNotes?: string;
}

export class CreateReservationRequestDto {
  @IsString()
  careUnitId!: string;

  @IsEnum(Urgency)
  urgency!: Urgency;

  @IsOptional()
  @IsBoolean()
  isDoctorReferral?: boolean;

  @IsOptional()
  @IsString()
  @Length(1, 2000)
  diagnosis?: string;

  @IsOptional()
  @IsString()
  @Length(0, 2000)
  referralNote?: string;

  @ValidateNested()
  @Type(() => PatientDto)
  patient!: PatientDto;
}

import { ArrayMaxSize, ArrayNotEmpty, IsArray, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { CareUnitFacilityItemDto } from './create-care-unit.request.dto';

export class SetCareUnitFacilitiesRequestDto {
  @IsArray()
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => CareUnitFacilityItemDto)
  facilities!: CareUnitFacilityItemDto[];
}

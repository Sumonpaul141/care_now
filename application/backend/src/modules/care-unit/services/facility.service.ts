import { HttpStatus, Injectable } from '@nestjs/common';
import { buildPaginationMeta } from '../../../common/dtos/pagination-meta.dto';
import type { PaginationMetaDto } from '../../../common/dtos/pagination-meta.dto';
import { ErrorCode } from '../../../common/enums/error-code.enum';
import { AppException } from '../../../common/exceptions/app.exception';
import type { FacilityResponseDto } from '../dtos/response/facility.response.dto';
import type {
  CreateFacilityRequestDto,
  UpdateFacilityRequestDto,
} from '../dtos/request/facility.request.dto';
import type { ListFacilitiesQueryDto } from '../dtos/request/list-facilities.query.dto';
import { toFacilityResponseDto } from '../mappers/care-unit.mapper';
import { FacilityRepository } from '../repositories/facility.repository';

export interface FacilityPage {
  items: FacilityResponseDto[];
  meta: PaginationMetaDto;
}

@Injectable()
export class FacilityService {
  constructor(private readonly facilityRepository: FacilityRepository) {}

  async list(query: ListFacilitiesQueryDto): Promise<FacilityPage> {
    const { items, total } = await this.facilityRepository.list(query);
    return {
      items: items.map(toFacilityResponseDto),
      meta: buildPaginationMeta(total, query.page, query.limit),
    };
  }

  async get(id: string): Promise<FacilityResponseDto> {
    const facility = await this.facilityRepository.findById(id);
    if (!facility) throw this.notFound('Facility not found.');
    return toFacilityResponseDto(facility);
  }

  async create(dto: CreateFacilityRequestDto): Promise<FacilityResponseDto> {
    if (await this.facilityRepository.findByCode(dto.code)) {
      throw this.conflict('A facility with this code already exists.');
    }
    const facility = await this.facilityRepository.create({
      code: dto.code,
      name: dto.name,
      category: dto.category,
      applicableUnitTypes: dto.applicableUnitTypes,
    });
    return toFacilityResponseDto(facility);
  }

  async update(
    id: string,
    dto: UpdateFacilityRequestDto,
  ): Promise<FacilityResponseDto> {
    const current = await this.facilityRepository.findById(id);
    if (!current) throw this.notFound('Facility not found.');

    if (
      dto.code &&
      dto.code !== current.code &&
      (await this.facilityRepository.findByCode(dto.code))
    ) {
      throw this.conflict('A facility with this code already exists.');
    }

    if (dto.applicableUnitTypes) {
      const attachedOutside = await this.facilityRepository.countAttachmentsOutsideTypes(
        id,
        dto.applicableUnitTypes,
      );
      if (attachedOutside > 0) {
        throw new AppException(
          ErrorCode.FACILITY_IN_USE,
          'This facility is attached to units that the new unit types would exclude.',
          HttpStatus.CONFLICT,
        );
      }
    }

    const updated = await this.facilityRepository.update(id, {
      ...(dto.code !== undefined ? { code: dto.code } : {}),
      ...(dto.name !== undefined ? { name: dto.name } : {}),
      ...(dto.category !== undefined ? { category: dto.category } : {}),
      ...(dto.applicableUnitTypes !== undefined
        ? { applicableUnitTypes: dto.applicableUnitTypes }
        : {}),
    });
    return toFacilityResponseDto(updated);
  }

  private notFound(message: string): AppException {
    return new AppException(ErrorCode.COMMON_NOT_FOUND, message, HttpStatus.NOT_FOUND);
  }

  private conflict(message: string): AppException {
    return new AppException(ErrorCode.COMMON_CONFLICT, message, HttpStatus.CONFLICT);
  }
}

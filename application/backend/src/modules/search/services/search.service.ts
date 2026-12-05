import { HttpStatus, Injectable } from '@nestjs/common';
import { buildPaginationMeta } from '../../../common/dtos/pagination-meta.dto';
import type { PaginationMetaDto } from '../../../common/dtos/pagination-meta.dto';
import { ErrorCode } from '../../../common/enums/error-code.enum';
import { AppException } from '../../../common/exceptions/app.exception';
import { SystemConfigService } from '../../../shared/config/system-config.service';
import {
  isAvailabilityStale,
  suggestAvailabilityStatus,
} from '../../../shared/utils/availability.util';
import {
  AVAILABILITY_LIMITED_THRESHOLD_KEY,
  AVAILABILITY_STALE_THRESHOLD_KEY,
  DEFAULT_LIMITED_THRESHOLD_PERCENT,
  DEFAULT_STALE_THRESHOLD_HOURS,
} from '../../care-unit/care-unit.constants';
import type { SearchCareUnitsQueryDto } from '../dtos/request/search-care-units.query.dto';
import type {
  CareUnitSearchDetailDto,
  CareUnitSearchItemDto,
} from '../dtos/response/search.response.dto';
import {
  toCareUnitSearchDetailDto,
  toCareUnitSearchItemDto,
} from '../mappers/search.mapper';
import type {
  SearchCareUnitComputed,
  SearchCareUnitModel,
  SearchQueryModel,
  SearchSort,
} from '../models/search.model';
import { SearchRepository } from '../repositories/search.repository';

export interface SearchPage {
  items: CareUnitSearchItemDto[];
  meta: PaginationMetaDto;
}

const EARTH_RADIUS_KM = 6371;

@Injectable()
export class SearchService {
  constructor(
    private readonly searchRepository: SearchRepository,
    private readonly systemConfigService: SystemConfigService,
  ) {}

  async searchCareUnits(dto: SearchCareUnitsQueryDto): Promise<SearchPage> {
    const query = this.normalize(dto);
    const [models, threshold, staleHours] = await Promise.all([
      this.searchRepository.findMany(query),
      this.systemConfigService.getNumber(
        AVAILABILITY_LIMITED_THRESHOLD_KEY,
        DEFAULT_LIMITED_THRESHOLD_PERCENT,
      ),
      this.systemConfigService.getNumber(
        AVAILABILITY_STALE_THRESHOLD_KEY,
        DEFAULT_STALE_THRESHOLD_HOURS,
      ),
    ]);

    const now = new Date();
    const computed = models.map((model) =>
      this.compute(model, query, threshold, staleHours, now),
    );

    const filtered = computed.filter((item) => {
      if (!query.includeFull && item.effectiveAvailableBeds <= 0) return false;
      if (query.availability && item.effectiveStatus !== query.availability) {
        return false;
      }
      if (
        query.radiusKm !== undefined &&
        (item.distanceKm === null || item.distanceKm > query.radiusKm)
      ) {
        return false;
      }
      return true;
    });

    const sort: SearchSort =
      query.sort ?? (query.latitude !== undefined ? 'distance' : 'availability');
    filtered.sort((a, b) => this.compare(a, b, sort));

    const start = (query.page - 1) * query.limit;
    return {
      items: filtered.slice(start, start + query.limit).map(toCareUnitSearchItemDto),
      meta: buildPaginationMeta(filtered.length, query.page, query.limit),
    };
  }

  async getCareUnit(id: string): Promise<CareUnitSearchDetailDto> {
    const model = await this.searchRepository.findPublicById(id);
    if (!model) {
      throw new AppException(
        ErrorCode.COMMON_NOT_FOUND,
        'Care unit not found.',
        HttpStatus.NOT_FOUND,
      );
    }
    const [threshold, staleHours] = await Promise.all([
      this.systemConfigService.getNumber(
        AVAILABILITY_LIMITED_THRESHOLD_KEY,
        DEFAULT_LIMITED_THRESHOLD_PERCENT,
      ),
      this.systemConfigService.getNumber(
        AVAILABILITY_STALE_THRESHOLD_KEY,
        DEFAULT_STALE_THRESHOLD_HOURS,
      ),
    ]);
    const query: SearchQueryModel = {
      page: 1,
      limit: 1,
      facilityIds: [],
      facilityMode: 'all',
      includeFull: true,
    };
    return toCareUnitSearchDetailDto(
      this.compute(model, query, threshold, staleHours, new Date()),
    );
  }

  private normalize(dto: SearchCareUnitsQueryDto): SearchQueryModel {
    if ((dto.lat === undefined) !== (dto.lng === undefined)) {
      throw this.validation('lat', 'Provide both lat and lng.');
    }
    if (dto.radiusKm !== undefined && dto.lat === undefined) {
      throw this.validation('radiusKm', 'Provide lat and lng to filter by distance.');
    }
    if (
      dto.priceMinMinor !== undefined &&
      dto.priceMaxMinor !== undefined &&
      dto.priceMinMinor > dto.priceMaxMinor
    ) {
      throw this.validation(
        'priceMaxMinor',
        'priceMaxMinor must be greater than or equal to priceMinMinor.',
      );
    }

    return {
      page: dto.page,
      limit: dto.limit,
      unitType: dto.unitType,
      city: dto.city,
      district: dto.district,
      search: dto.search,
      latitude: dto.lat,
      longitude: dto.lng,
      radiusKm: dto.radiusKm,
      facilityIds: [...new Set(dto.facilities ?? [])],
      facilityMode: dto.facilityMode,
      availability: dto.availability,
      priceMinMinor: dto.priceMinMinor,
      priceMaxMinor: dto.priceMaxMinor,
      hospitalType: dto.hospitalType,
      includeFull: dto.includeFull === 'true' || dto.availability === 'FULL',
      sort: dto.sort,
    };
  }

  private compute(
    model: SearchCareUnitModel,
    query: SearchQueryModel,
    thresholdPercent: number,
    staleHours: number,
    now: Date,
  ): SearchCareUnitComputed {
    const effectiveAvailableBeds = Math.max(
      model.availableBeds - model.activeHolds,
      0,
    );
    return {
      ...model,
      effectiveAvailableBeds,
      effectiveStatus: suggestAvailabilityStatus(
        effectiveAvailableBeds,
        model.totalBeds,
        thresholdPercent,
      ),
      distanceKm: this.distanceTo(model, query),
      isStale: isAvailabilityStale(
        model.lastAvailabilityUpdateAt,
        now,
        staleHours,
      ),
    };
  }

  private distanceTo(
    model: SearchCareUnitModel,
    query: SearchQueryModel,
  ): number | null {
    const { latitude, longitude } = query;
    const hospital = model.hospital;
    if (
      latitude === undefined ||
      longitude === undefined ||
      hospital.latitude === null ||
      hospital.longitude === null
    ) {
      return null;
    }
    return round(
      haversineKm(latitude, longitude, hospital.latitude, hospital.longitude),
    );
  }

  private compare(
    a: SearchCareUnitComputed,
    b: SearchCareUnitComputed,
    sort: SearchSort,
  ): number {
    switch (sort) {
      case 'distance':
        return (
          compareDistance(a, b) ||
          compareAvailability(a, b) ||
          compareUpdated(a, b) ||
          tieBreak(a, b)
        );
      case 'availability':
        return (
          compareAvailability(a, b) ||
          compareDistance(a, b) ||
          compareUpdated(a, b) ||
          tieBreak(a, b)
        );
      case 'updated':
        return (
          compareUpdated(a, b) ||
          compareDistance(a, b) ||
          compareAvailability(a, b) ||
          tieBreak(a, b)
        );
    }
  }

  private validation(field: string, message: string): AppException {
    return new AppException(
      ErrorCode.VALIDATION_ERROR,
      'Validation failed',
      HttpStatus.BAD_REQUEST,
      [{ field, constraints: [message] }],
    );
  }
}

function haversineKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const toRad = (degrees: number): number => (degrees * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return EARTH_RADIUS_KM * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function round(value: number): number {
  return Math.round(value * 10) / 10;
}

function compareDistance(
  a: SearchCareUnitComputed,
  b: SearchCareUnitComputed,
): number {
  if (a.distanceKm === null && b.distanceKm === null) return 0;
  if (a.distanceKm === null) return 1;
  if (b.distanceKm === null) return -1;
  return a.distanceKm - b.distanceKm;
}

function compareAvailability(
  a: SearchCareUnitComputed,
  b: SearchCareUnitComputed,
): number {
  return b.effectiveAvailableBeds - a.effectiveAvailableBeds;
}

function compareUpdated(
  a: SearchCareUnitComputed,
  b: SearchCareUnitComputed,
): number {
  return b.lastAvailabilityUpdateAt.getTime() - a.lastAvailabilityUpdateAt.getTime();
}

function tieBreak(
  a: SearchCareUnitComputed,
  b: SearchCareUnitComputed,
): number {
  return a.id.localeCompare(b.id);
}

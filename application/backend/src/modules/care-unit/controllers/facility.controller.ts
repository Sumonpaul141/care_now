import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { Public } from '../../../common/decorators/public.decorator';
import { ResponseMessage } from '../../../common/decorators/response-message.decorator';
import { Roles } from '../../../common/decorators/roles.decorator';
import type { FacilityResponseDto } from '../dtos/response/facility.response.dto';
import {
  CreateFacilityRequestDto,
  UpdateFacilityRequestDto,
} from '../dtos/request/facility.request.dto';
import { ListFacilitiesQueryDto } from '../dtos/request/list-facilities.query.dto';
import { type FacilityPage, FacilityService } from '../services/facility.service';

@Controller('facilities')
export class FacilityController {
  constructor(private readonly facilityService: FacilityService) {}

  @Public()
  @Get()
  @ResponseMessage('Facilities retrieved.')
  list(@Query() query: ListFacilitiesQueryDto): Promise<FacilityPage> {
    return this.facilityService.list(query);
  }

  @Public()
  @Get(':id')
  @ResponseMessage('Facility retrieved.')
  get(@Param('id', ParseUUIDPipe) id: string): Promise<FacilityResponseDto> {
    return this.facilityService.get(id);
  }

  @Post()
  @Roles(UserRole.PLATFORM_ADMIN)
  @HttpCode(HttpStatus.CREATED)
  @ResponseMessage('Facility created.')
  create(@Body() dto: CreateFacilityRequestDto): Promise<FacilityResponseDto> {
    return this.facilityService.create(dto);
  }

  @Patch(':id')
  @Roles(UserRole.PLATFORM_ADMIN)
  @ResponseMessage('Facility updated.')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateFacilityRequestDto,
  ): Promise<FacilityResponseDto> {
    return this.facilityService.update(id, dto);
  }
}

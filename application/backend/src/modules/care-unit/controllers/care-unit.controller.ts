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
  Put,
  Query,
} from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { ResponseMessage } from '../../../common/decorators/response-message.decorator';
import { Roles } from '../../../common/decorators/roles.decorator';
import type { AuthUser } from '../../../common/types/auth-user.type';
import type { AvailabilityUpdateResponseDto } from '../dtos/response/availability-log.response.dto';
import type { CareUnitResponseDto } from '../dtos/response/care-unit.response.dto';
import { ListAvailabilityLogsQueryDto } from '../dtos/request/list-availability-logs.query.dto';
import { SetCareUnitFacilitiesRequestDto } from '../dtos/request/set-facilities.request.dto';
import { UpdateAvailabilityRequestDto } from '../dtos/request/update-availability.request.dto';
import { UpdateCareUnitRequestDto } from '../dtos/request/update-care-unit.request.dto';
import {
  type AvailabilityLogPage,
  CareUnitService,
} from '../services/care-unit.service';

@Controller('care-units')
export class CareUnitController {
  constructor(private readonly careUnits: CareUnitService) {}

  @Get(':id')
  @Roles(UserRole.HOSPITAL_ADMIN, UserRole.HOSPITAL_STAFF)
  @ResponseMessage('Care unit retrieved.')
  get(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthUser,
  ): Promise<CareUnitResponseDto> {
    return this.careUnits.get(id, user);
  }

  @Patch(':id')
  @Roles(UserRole.HOSPITAL_ADMIN)
  @ResponseMessage('Care unit updated.')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: UpdateCareUnitRequestDto,
  ): Promise<CareUnitResponseDto> {
    return this.careUnits.update(id, user, dto);
  }

  @Put(':id/facilities')
  @Roles(UserRole.HOSPITAL_ADMIN)
  @ResponseMessage('Care unit facilities updated.')
  setFacilities(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: SetCareUnitFacilitiesRequestDto,
  ): Promise<CareUnitResponseDto> {
    return this.careUnits.setFacilities(id, user, dto);
  }

  @Patch(':id/availability')
  @Roles(UserRole.HOSPITAL_ADMIN, UserRole.HOSPITAL_STAFF)
  @ResponseMessage('Availability updated.')
  updateAvailability(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: UpdateAvailabilityRequestDto,
  ): Promise<AvailabilityUpdateResponseDto> {
    return this.careUnits.updateAvailability(id, user, dto);
  }

  @Get(':id/availability-logs')
  @Roles(UserRole.HOSPITAL_ADMIN, UserRole.HOSPITAL_STAFF)
  @ResponseMessage('Availability history retrieved.')
  listAvailabilityLogs(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthUser,
    @Query() query: ListAvailabilityLogsQueryDto,
  ): Promise<AvailabilityLogPage> {
    return this.careUnits.listAvailabilityLogs(id, user, query);
  }

  @Post(':id/deactivate')
  @Roles(UserRole.HOSPITAL_ADMIN)
  @HttpCode(HttpStatus.OK)
  @ResponseMessage('Care unit deactivated.')
  deactivate(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthUser,
  ): Promise<CareUnitResponseDto> {
    return this.careUnits.setActive(id, user, false);
  }

  @Post(':id/reactivate')
  @Roles(UserRole.HOSPITAL_ADMIN)
  @HttpCode(HttpStatus.OK)
  @ResponseMessage('Care unit reactivated.')
  reactivate(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthUser,
  ): Promise<CareUnitResponseDto> {
    return this.careUnits.setActive(id, user, true);
  }
}

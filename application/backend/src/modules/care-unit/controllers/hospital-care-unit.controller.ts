import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { ResponseMessage } from '../../../common/decorators/response-message.decorator';
import { Roles } from '../../../common/decorators/roles.decorator';
import type { AuthUser } from '../../../common/types/auth-user.type';
import type { CareUnitResponseDto } from '../dtos/response/care-unit.response.dto';
import { CreateCareUnitRequestDto } from '../dtos/request/create-care-unit.request.dto';
import { CareUnitService } from '../services/care-unit.service';

@Controller('hospitals/:hospitalId/care-units')
export class HospitalCareUnitController {
  constructor(private readonly careUnitService: CareUnitService) {}

  @Post()
  @Roles(UserRole.HOSPITAL_ADMIN)
  @HttpCode(HttpStatus.CREATED)
  @ResponseMessage('Care unit created.')
  create(
    @Param('hospitalId', ParseUUIDPipe) hospitalId: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: CreateCareUnitRequestDto,
  ): Promise<CareUnitResponseDto> {
    return this.careUnitService.create(hospitalId, user, dto);
  }

  @Get()
  @Roles(UserRole.HOSPITAL_ADMIN, UserRole.HOSPITAL_STAFF)
  @ResponseMessage('Care units retrieved.')
  list(
    @Param('hospitalId', ParseUUIDPipe) hospitalId: string,
    @CurrentUser() user: AuthUser,
  ): Promise<CareUnitResponseDto[]> {
    return this.careUnitService.list(hospitalId, user);
  }

  @Get(':id')
  @Roles(UserRole.HOSPITAL_ADMIN, UserRole.HOSPITAL_STAFF)
  @ResponseMessage('Care unit retrieved.')
  get(
    @Param('hospitalId', ParseUUIDPipe) hospitalId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthUser,
  ): Promise<CareUnitResponseDto> {
    return this.careUnitService.getForHospital(hospitalId, id, user);
  }
}

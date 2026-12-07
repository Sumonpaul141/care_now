import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { ResponseMessage } from '../../../common/decorators/response-message.decorator';
import { Roles } from '../../../common/decorators/roles.decorator';
import type { AuthUser } from '../../../common/types/auth-user.type';
import { UpdateHospitalRequestDto } from '../../hospital/dtos/request/update-hospital.request.dto';
import type { HospitalResponseDto } from '../../hospital/dtos/response/hospital.response.dto';
import { CreateAdminHospitalRequestDto } from '../dtos/request/create-admin-hospital.request.dto';
import type { CreatedAdminHospitalResponseDto } from '../dtos/response/created-admin-hospital.response.dto';
import { AdminHospitalService } from '../services/admin-hospital.service';

@Controller('admin/hospitals')
@Roles(UserRole.PLATFORM_ADMIN)
export class AdminHospitalController {
  constructor(private readonly adminHospitalService: AdminHospitalService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ResponseMessage('Hospital created and verified.')
  create(
    @CurrentUser() user: AuthUser,
    @Body() dto: CreateAdminHospitalRequestDto,
  ): Promise<CreatedAdminHospitalResponseDto> {
    return this.adminHospitalService.create(user, dto);
  }

  @Patch(':id')
  @ResponseMessage('Hospital updated.')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: UpdateHospitalRequestDto,
  ): Promise<HospitalResponseDto> {
    return this.adminHospitalService.update(user, id, dto);
  }
}

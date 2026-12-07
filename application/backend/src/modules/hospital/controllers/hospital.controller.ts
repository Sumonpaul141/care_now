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
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { ResponseMessage } from '../../../common/decorators/response-message.decorator';
import { Roles } from '../../../common/decorators/roles.decorator';
import type { AuthUser } from '../../../common/types/auth-user.type';
import type { CreatedStaffResponseDto } from '../dtos/response/created-staff.response.dto';
import type { StaffResponseDto } from '../dtos/response/hospital-staff.response.dto';
import type { HospitalResponseDto } from '../dtos/response/hospital.response.dto';
import { ListHospitalsQueryDto } from '../dtos/request/list-hospitals.query.dto';
import { RegisterHospitalRequestDto } from '../dtos/request/register-hospital.request.dto';
import { ReviewHospitalRequestDto } from '../dtos/request/review-hospital.request.dto';
import { UpdateHospitalRequestDto } from '../dtos/request/update-hospital.request.dto';
import {
  CreateHospitalStaffRequestDto,
  UpdateHospitalStaffRequestDto,
} from '../dtos/request/hospital-staff.request.dto';
import { type HospitalPage, HospitalService } from '../services/hospital.service';

@Controller('hospitals')
export class HospitalController {
  constructor(private readonly hospitalService: HospitalService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ResponseMessage('Hospital registered. Verification is pending.')
  register(
    @CurrentUser() user: AuthUser,
    @Body() dto: RegisterHospitalRequestDto,
  ): Promise<HospitalResponseDto> {
    return this.hospitalService.register(user.id, dto);
  }

  @Get('me')
  @Roles(UserRole.HOSPITAL_ADMIN, UserRole.HOSPITAL_STAFF)
  @ResponseMessage('Hospital retrieved.')
  getMine(@CurrentUser() user: AuthUser): Promise<HospitalResponseDto> {
    return this.hospitalService.getMine(user);
  }

  @Get()
  @Roles(UserRole.PLATFORM_ADMIN)
  @ResponseMessage('Hospitals retrieved.')
  list(@Query() query: ListHospitalsQueryDto): Promise<HospitalPage> {
    return this.hospitalService.listForAdmin(query);
  }

  @Get('cities')
  @Roles(UserRole.PLATFORM_ADMIN)
  @ResponseMessage('Hospital cities retrieved.')
  listCities(): Promise<string[]> {
    return this.hospitalService.listCities();
  }

  @Get(':id')
  @Roles(UserRole.HOSPITAL_ADMIN, UserRole.HOSPITAL_STAFF, UserRole.PLATFORM_ADMIN)
  @ResponseMessage('Hospital retrieved.')
  get(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthUser,
  ): Promise<HospitalResponseDto> {
    return this.hospitalService.get(id, user);
  }

  @Patch(':id')
  @Roles(UserRole.HOSPITAL_ADMIN)
  @ResponseMessage('Hospital profile updated.')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: UpdateHospitalRequestDto,
  ): Promise<HospitalResponseDto> {
    return this.hospitalService.update(id, user, dto);
  }

  @Post(':id/review')
  @Roles(UserRole.PLATFORM_ADMIN)
  @HttpCode(HttpStatus.OK)
  @ResponseMessage('Hospital review recorded.')
  review(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: ReviewHospitalRequestDto,
  ): Promise<HospitalResponseDto> {
    return this.hospitalService.review(id, user.id, dto);
  }

  @Get(':id/staff')
  @Roles(UserRole.HOSPITAL_ADMIN)
  @ResponseMessage('Hospital staff retrieved.')
  listStaff(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthUser,
  ): Promise<StaffResponseDto[]> {
    return this.hospitalService.listStaff(id, user);
  }

  @Post(':id/staff')
  @Roles(UserRole.HOSPITAL_ADMIN)
  @HttpCode(HttpStatus.CREATED)
  @ResponseMessage('Staff account created. Verify the phone number to activate it.')
  createStaff(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: CreateHospitalStaffRequestDto,
  ): Promise<CreatedStaffResponseDto> {
    return this.hospitalService.createStaff(id, user, dto);
  }

  @Patch(':id/staff/:staffId')
  @Roles(UserRole.HOSPITAL_ADMIN)
  @ResponseMessage('Staff account updated.')
  updateStaff(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('staffId', ParseUUIDPipe) staffId: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: UpdateHospitalStaffRequestDto,
  ): Promise<StaffResponseDto> {
    return this.hospitalService.updateStaff(id, staffId, user, dto);
  }
}

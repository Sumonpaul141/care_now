import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { ResponseMessage } from '../../../common/decorators/response-message.decorator';
import { Roles } from '../../../common/decorators/roles.decorator';
import type { AuthUser } from '../../../common/types/auth-user.type';
import { ListReservationsQueryDto } from '../dtos/request/list-reservations.query.dto';
import { ReservationDecisionDto } from '../dtos/request/reservation-decision.request.dto';
import type { ReservationResponseDto } from '../dtos/response/reservation.response.dto';
import type { ReservationPage } from '../services/reservation.service';
import { ReservationService } from '../services/reservation.service';

@Controller('hospitals')
export class HospitalReservationController {
  constructor(private readonly reservationService: ReservationService) {}

  @Get(':hospitalId/reservations')
  @Roles(UserRole.HOSPITAL_ADMIN, UserRole.HOSPITAL_STAFF)
  @ResponseMessage('Hospital reservation inbox retrieved.')
  inbox(
    @Param('hospitalId', ParseUUIDPipe) hospitalId: string,
    @CurrentUser() user: AuthUser,
    @Query() query: ListReservationsQueryDto,
  ): Promise<ReservationPage> {
    return this.reservationService.listForHospital(hospitalId, user, query);
  }

  @Post(':hospitalId/reservations/:id/confirm')
  @Roles(UserRole.HOSPITAL_ADMIN, UserRole.HOSPITAL_STAFF)
  @ResponseMessage('Reservation confirmed.')
  confirm(
    @Param('hospitalId', ParseUUIDPipe) hospitalId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthUser,
  ): Promise<ReservationResponseDto> {
    return this.reservationService.confirm(hospitalId, id, user);
  }

  @Post(':hospitalId/reservations/:id/reject')
  @Roles(UserRole.HOSPITAL_ADMIN, UserRole.HOSPITAL_STAFF)
  @ResponseMessage('Reservation rejected.')
  reject(
    @Param('hospitalId', ParseUUIDPipe) hospitalId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: ReservationDecisionDto,
  ): Promise<ReservationResponseDto> {
    return this.reservationService.reject(hospitalId, id, user, dto.reason ?? '');
  }

  @Post(':hospitalId/reservations/:id/admit')
  @Roles(UserRole.HOSPITAL_ADMIN, UserRole.HOSPITAL_STAFF)
  @ResponseMessage('Reservation marked admitted.')
  admit(
    @Param('hospitalId', ParseUUIDPipe) hospitalId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthUser,
  ): Promise<ReservationResponseDto> {
    return this.reservationService.admit(hospitalId, id, user);
  }

  @Post(':hospitalId/reservations/:id/no-show')
  @Roles(UserRole.HOSPITAL_ADMIN, UserRole.HOSPITAL_STAFF)
  @ResponseMessage('Reservation marked no-show.')
  noShow(
    @Param('hospitalId', ParseUUIDPipe) hospitalId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthUser,
  ): Promise<ReservationResponseDto> {
    return this.reservationService.noShow(hospitalId, id, user);
  }
}

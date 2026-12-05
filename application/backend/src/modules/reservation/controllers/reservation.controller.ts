import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { Public } from '../../../common/decorators/public.decorator';
import { ResponseMessage } from '../../../common/decorators/response-message.decorator';
import type { AuthUser } from '../../../common/types/auth-user.type';
import { CreateReservationRequestDto } from '../dtos/request/create-reservation.request.dto';
import { ListReservationsQueryDto } from '../dtos/request/list-reservations.query.dto';
import { ReservationDecisionDto } from '../dtos/request/reservation-decision.request.dto';
import type { ReservationResponseDto } from '../dtos/response/reservation.response.dto';
import type { ReservationPage } from '../services/reservation.service';
import { ReservationService } from '../services/reservation.service';

@Controller('reservations')
export class ReservationController {
  constructor(private readonly reservationService: ReservationService) {}

  @Post()
  @ResponseMessage('Reservation request submitted.')
  create(
    @Body() dto: CreateReservationRequestDto,
    @CurrentUser() user: AuthUser,
  ): Promise<ReservationResponseDto> {
    return this.reservationService.create(dto, user);
  }

  @Get('me')
  @ResponseMessage('Your reservations retrieved.')
  listMine(
    @CurrentUser() user: AuthUser,
    @Query() query: ListReservationsQueryDto,
  ): Promise<ReservationPage> {
    return this.reservationService.listForRequester(user, query);
  }

  @Get(':id')
  @ResponseMessage('Reservation retrieved.')
  get(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthUser,
  ): Promise<ReservationResponseDto> {
    return this.reservationService.getForRequester(id, user);
  }

  @Post(':id/cancel')
  @ResponseMessage('Reservation cancelled.')
  cancel(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: ReservationDecisionDto,
  ): Promise<ReservationResponseDto> {
    return this.reservationService.cancel(id, user, dto.reason);
  }
}

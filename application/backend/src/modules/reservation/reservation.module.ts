import { Module } from '@nestjs/common';
import { AppConfigModule } from '../../shared/config/config.module';
import { AuthModule } from '../auth/auth.module';
import { HospitalModule } from '../hospital/hospital.module';
import { HospitalReservationController } from './controllers/hospital-reservation.controller';
import { ReservationController } from './controllers/reservation.controller';
import { ReservationRepository } from './repositories/reservation.repository';
import { ReservationService } from './services/reservation.service';

@Module({
  imports: [AppConfigModule, AuthModule, HospitalModule],
  controllers: [ReservationController, HospitalReservationController],
  providers: [ReservationService, ReservationRepository],
  exports: [ReservationService],
})
export class ReservationModule {}

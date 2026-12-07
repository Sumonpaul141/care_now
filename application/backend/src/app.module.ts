import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { AppController } from './app.controller';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard';
import { RolesGuard } from './common/guards/roles.guard';
import { AuthModule } from './modules/auth/auth.module';
import { AdminModule } from './modules/admin/admin.module';
import { CareUnitModule } from './modules/care-unit/care-unit.module';
import { HospitalModule } from './modules/hospital/hospital.module';
import { SearchModule } from './modules/search/search.module';
import { ReservationModule } from './modules/reservation/reservation.module';
import { AppConfigModule } from './shared/config/config.module';
import { DatabaseModule } from './shared/database/database.module';
import { SecurityModule } from './shared/security/security.module';

@Module({
  imports: [
    AppConfigModule,
    DatabaseModule,
    SecurityModule,
    AuthModule,
    AdminModule,
    HospitalModule,
    CareUnitModule,
    SearchModule,
    ReservationModule,
  ],
  controllers: [AppController],
  providers: [
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AppModule {}

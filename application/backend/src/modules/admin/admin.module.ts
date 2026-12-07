import { Module } from '@nestjs/common';
import { AppConfigModule } from '../../shared/config/config.module';
import { AuthModule } from '../auth/auth.module';
import { CareUnitModule } from '../care-unit/care-unit.module';
import { HospitalModule } from '../hospital/hospital.module';
import { RefreshTokenRepository } from '../auth/repositories/refresh-token.repository';
import { AdminHospitalController } from './controllers/admin-hospital.controller';
import { AdminUserController } from './controllers/admin-user.controller';
import { AdminUserRepository } from './repositories/admin-user.repository';
import { AdminHospitalService } from './services/admin-hospital.service';
import { AdminUserService } from './services/admin-user.service';

@Module({
  imports: [AppConfigModule, AuthModule, HospitalModule, CareUnitModule],
  controllers: [AdminUserController, AdminHospitalController],
  providers: [
    AdminUserService,
    AdminHospitalService,
    AdminUserRepository,
    RefreshTokenRepository,
  ],
})
export class AdminModule {}

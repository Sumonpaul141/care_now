import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { HospitalController } from './controllers/hospital.controller';
import { HospitalRepository } from './repositories/hospital.repository';
import { HospitalStaffRepository } from './repositories/hospital-staff.repository';
import { HospitalAccessService } from './services/hospital-access.service';
import { HospitalService } from './services/hospital.service';

@Module({
  imports: [AuthModule],
  controllers: [HospitalController],
  providers: [
    HospitalService,
    HospitalAccessService,
    HospitalRepository,
    HospitalStaffRepository,
  ],
  exports: [
    HospitalAccessService,
    HospitalRepository,
    HospitalStaffRepository,
  ],
})
export class HospitalModule {}

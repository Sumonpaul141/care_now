import { Module } from '@nestjs/common';
import { AppConfigModule } from '../../shared/config/config.module';
import { HospitalModule } from '../hospital/hospital.module';
import { CareUnitController } from './controllers/care-unit.controller';
import { FacilityController } from './controllers/facility.controller';
import { HospitalCareUnitController } from './controllers/hospital-care-unit.controller';
import { CareUnitRepository } from './repositories/care-unit.repository';
import { FacilityRepository } from './repositories/facility.repository';
import { CareUnitService } from './services/care-unit.service';
import { FacilityService } from './services/facility.service';

@Module({
  imports: [AppConfigModule, HospitalModule],
  controllers: [HospitalCareUnitController, CareUnitController, FacilityController],
  providers: [CareUnitService, FacilityService, CareUnitRepository, FacilityRepository],
  exports: [CareUnitRepository],
})
export class CareUnitModule {}

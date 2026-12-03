import { Module } from '@nestjs/common';
import { ControlVehicularController } from './controllers/control-vehicular.controller';
import { ControlVehicularService } from './services/control-vehicular.service';
import { ControlVehicularRepository } from './repositories/control-vehicular.repository';
import { ReportesController } from './controllers/reportes.controller';
import { ReportesService } from './services/reportes.service';
import { ReportesRepository } from './repositories/reportes.repository';

@Module({
  controllers: [ControlVehicularController, ReportesController],
  providers: [ControlVehicularService, ControlVehicularRepository, ReportesService, ReportesRepository],
  exports: [ControlVehicularService],
})
export class ControlVehicularModule {}

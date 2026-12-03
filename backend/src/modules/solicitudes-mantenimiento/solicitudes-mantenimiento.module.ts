import { Module } from '@nestjs/common';
import { MiVehiculoController, SolicitudesOperadorController } from './controllers/solicitud.controller';
import { SolicitudService } from './services/solicitud.service';
import { SolicitudRepository } from './repositories/solicitud.repository';
import { ControlVehicularModule } from '../control-vehicular/control-vehicular.module';
import { CatalogosVehiculoModule } from '../catalogos-vehiculo/catalogos-vehiculo.module';

@Module({
  imports: [ControlVehicularModule, CatalogosVehiculoModule],
  controllers: [MiVehiculoController, SolicitudesOperadorController],
  providers: [SolicitudService, SolicitudRepository],
})
export class SolicitudesMantenimientoModule {}

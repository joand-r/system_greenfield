import { Module } from '@nestjs/common';
import { PropiedadesController } from './propiedades.controller';
import { PropiedadesService } from './propiedades.service';
import { PropiedadesEstadoService } from './propiedades.estado';

@Module({
  controllers: [PropiedadesController],
  providers: [PropiedadesService, PropiedadesEstadoService],
})
export class PropiedadesModule {}

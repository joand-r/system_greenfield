import { Module } from '@nestjs/common';
import { AccesorioController } from './controllers/accesorio.controller';
import { TipoMantenimientoController } from './controllers/tipo-mantenimiento.controller';
import { TallerController } from './controllers/taller.controller';
import { CatalogoVehiculoService } from './services/catalogo-vehiculo.service';
import { CatalogoVehiculoRepository } from './repositories/catalogo-vehiculo.repository';

@Module({
  controllers: [AccesorioController, TipoMantenimientoController, TallerController],
  providers: [CatalogoVehiculoService, CatalogoVehiculoRepository],
  exports: [CatalogoVehiculoService],
})
export class CatalogosVehiculoModule {}

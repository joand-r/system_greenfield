import { Module } from '@nestjs/common';
import { MovimientoController } from './controllers/movimiento.controller';
import { MovimientoService } from './services/movimiento.service';
import { MovimientoRepository } from './repositories/movimiento.repository';

@Module({
  controllers: [MovimientoController],
  providers: [MovimientoService, MovimientoRepository],
  exports: [MovimientoService, MovimientoRepository],
})
export class MovimientosModule {}

import { Module } from '@nestjs/common';
import { ActivoController } from './controllers/activo.controller';
import { ActivoService } from './services/activo.service';
import { ActivoRepository } from './repositories/activo.repository';

@Module({
  controllers: [ActivoController],
  providers: [ActivoService, ActivoRepository],
  exports: [ActivoService, ActivoRepository],
})
export class ActivosModule {}

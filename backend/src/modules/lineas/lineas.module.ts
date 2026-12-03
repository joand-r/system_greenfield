import { Module } from '@nestjs/common';
import { LineaController } from './controllers/linea.controller';
import { LineaService } from './services/linea.service';
import { LineaRepository } from './repositories/linea.repository';

@Module({
  controllers: [LineaController],
  providers: [LineaService, LineaRepository],
  exports: [LineaService, LineaRepository],
})
export class LineasModule {}

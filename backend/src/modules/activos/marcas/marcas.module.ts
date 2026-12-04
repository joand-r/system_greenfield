import { Module } from '@nestjs/common';
import { MarcaController } from './controllers/marca.controller';
import { MarcaService } from './services/marca.service';
import { MarcaRepository } from './repositories/marca.repository';

@Module({
  controllers: [MarcaController],
  providers: [MarcaService, MarcaRepository],
  exports: [MarcaService, MarcaRepository],
})
export class MarcasModule {}

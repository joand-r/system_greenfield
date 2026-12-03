import { Module } from '@nestjs/common';
import { MapaController } from './controllers/mapa.controller';
import { MapaService } from './services/mapa.service';
import { MapaRepository } from './repositories/mapa.repository';
import { UploadModule } from '../upload/upload.module';

@Module({
  imports: [UploadModule],
  controllers: [MapaController],
  providers: [MapaService, MapaRepository],
})
export class TrialsModule {}

import { Module } from '@nestjs/common';
import {
  CajaAlertasController,
  CajaChicaController,
  CajaConfigController,
  CajaReposicionController,
} from './controllers/caja-chica.controller';
import { CajaChicaService } from './services/caja-chica.service';
import { CajaChicaRepository } from './repositories/caja-chica.repository';

@Module({
  controllers: [CajaChicaController, CajaReposicionController, CajaConfigController, CajaAlertasController],
  providers: [CajaChicaService, CajaChicaRepository],
})
export class CajaChicaModule {}

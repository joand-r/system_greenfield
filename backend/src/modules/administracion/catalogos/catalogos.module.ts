import { Module } from '@nestjs/common';
import { CatalogosController } from './controllers/catalogos.controller';
import { CatalogosService } from './services/catalogos.service';
import { CatalogosRepository } from './repositories/catalogos.repository';

@Module({
  controllers: [CatalogosController],
  providers: [CatalogosService, CatalogosRepository],
})
export class CatalogosModule {}

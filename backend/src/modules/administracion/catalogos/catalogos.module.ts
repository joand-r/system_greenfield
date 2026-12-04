import { Module } from '@nestjs/common';
import { CatalogosController } from './controllers/catalogos.controller';
import { CatalogosService } from './services/catalogos.service';

@Module({
  controllers: [CatalogosController],
  providers: [CatalogosService],
})
export class CatalogosModule {}

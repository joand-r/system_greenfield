import { Module } from '@nestjs/common';
import { ActivoController } from './controllers/activo.controller';
import { ActivoService } from './services/activo.service';
import { ActivoRepository } from './repositories/activo.repository';
import { UploadModule } from '../../upload/upload.module';

@Module({
  imports: [UploadModule],
  controllers: [ActivoController],
  providers: [ActivoService, ActivoRepository],
  exports: [ActivoService, ActivoRepository],
})
export class ActivosModule {}

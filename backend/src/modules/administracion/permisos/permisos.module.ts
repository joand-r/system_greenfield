import { Global, Module } from '@nestjs/common';
import { PermisosService } from './services/permisos.service';
import { PermisosRepository } from './repositories/permisos.repository';
import { PermisosController } from './controllers/permisos.controller';
import { ModuloGuard } from '@/common/guards/modulo.guard';

@Global()
@Module({
  controllers: [PermisosController],
  providers: [PermisosService, PermisosRepository, ModuloGuard],
  exports: [PermisosService, ModuloGuard],
})
export class PermisosModule {}

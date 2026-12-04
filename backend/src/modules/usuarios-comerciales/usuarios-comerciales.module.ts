import { Module } from '@nestjs/common';
import { UsuariosComercialesController } from './controllers/usuarios-comerciales.controller';
import { UsuariosComercialesService } from './services/usuarios-comerciales.service';
import { UsuariosComercialesRepository } from './repositories/usuarios-comerciales.repository';

@Module({
  controllers: [UsuariosComercialesController],
  providers: [UsuariosComercialesService, UsuariosComercialesRepository],
})
export class UsuariosComercialesModule {}

import { Global, Module } from '@nestjs/common';
import { NotificacionesController } from './controllers/notificaciones.controller';
import { NotificacionesService } from './services/notificaciones.service';
import { NotificacionRepository } from './repositories/notificacion.repository';

@Global()
@Module({
  controllers: [NotificacionesController],
  providers: [NotificacionesService, NotificacionRepository],
  exports: [NotificacionesService],
})
export class NotificacionesModule {}

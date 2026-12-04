import { Module } from '@nestjs/common';
import { ComentarioController } from './controllers/comentario.controller';
import { ComentarioService } from './services/comentario.service';
import { ComentarioRepository } from './repositories/comentario.repository';

@Module({
  controllers: [ComentarioController],
  providers: [ComentarioService, ComentarioRepository],
})
export class ComentariosModule {}

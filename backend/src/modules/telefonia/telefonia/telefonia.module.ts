import { Module } from '@nestjs/common';
import { TelefoniaController } from './controllers/telefonia.controller';
import { TelefoniaService } from './services/telefonia.service';
import { TelefoniaRepository } from './repositories/telefonia.repository';

@Module({
  controllers: [TelefoniaController],
  providers: [TelefoniaService, TelefoniaRepository],
  exports: [TelefoniaService, TelefoniaRepository],
})
export class TelefoniaModule {}

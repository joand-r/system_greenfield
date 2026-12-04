import { Module } from '@nestjs/common';
import { LugarController } from './controllers/lugar.controller';
import { LugarService } from './services/lugar.service';
import { LugarRepository } from './repositories/lugar.repository';

@Module({
  controllers: [LugarController],
  providers: [LugarService, LugarRepository],
  exports: [LugarService, LugarRepository],
})
export class LugaresModule {}

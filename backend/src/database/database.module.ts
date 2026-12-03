import { Global, Module } from '@nestjs/common';
import { DatabaseService } from './database.service';
import { AuditoriaService } from './auditoria.service';

@Global()
@Module({
  providers: [DatabaseService, AuditoriaService],
  exports: [DatabaseService, AuditoriaService],
})
export class DatabaseModule {}

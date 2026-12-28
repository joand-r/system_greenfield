import { Module } from '@nestjs/common';
import { KilometrajeController } from './controllers/kilometraje.controller';
import { KilometrajeService } from './services/kilometraje.service';
import { SincronizacionProgramada } from './services/sincronizacion.programada';
import { KilometrajeRepository } from './repositories/kilometraje.repository';
import { GoogleSheetsLector } from './hoja/google-sheets.lector';

@Module({
  controllers: [KilometrajeController],
  providers: [KilometrajeService, SincronizacionProgramada, KilometrajeRepository, GoogleSheetsLector],
})
export class KilometrajeModule {}

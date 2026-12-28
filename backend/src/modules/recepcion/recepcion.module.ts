import { Module } from '@nestjs/common';
import { UploadModule } from '../upload/upload.module';
import { RecepcionController } from './controllers/recepcion.controller';
import { ContactosService } from './services/contactos.service';
import { PersonalService } from './services/personal.service';
import { DocumentosService } from './services/documentos.service';
import { RecInventarioService } from './services/inventario.service';
import { ReportesService } from './services/reportes.service';
import { ContactosRepository } from './repositories/contactos.repository';
import { PersonalRepository } from './repositories/personal.repository';
import { DocumentosRepository } from './repositories/documentos.repository';
import { RecInventarioRepository } from './repositories/inventario.repository';
import { ReportesRepository } from './repositories/reportes.repository';

@Module({
  imports: [UploadModule],
  controllers: [RecepcionController],
  providers: [
    ContactosService,
    PersonalService,
    DocumentosService,
    RecInventarioService,
    ReportesService,
    ContactosRepository,
    PersonalRepository,
    DocumentosRepository,
    RecInventarioRepository,
    ReportesRepository,
  ],
})
export class RecepcionModule {}

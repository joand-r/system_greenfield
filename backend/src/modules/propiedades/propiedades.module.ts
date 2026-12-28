import { Module } from '@nestjs/common';
import { PropiedadesController } from './controllers/propiedades.controller';
import { PropiedadesContexto } from './services/contexto.service';
import { ConfiguracionService } from './services/configuracion.service';
import { InventarioService } from './services/inventario.service';
import { EquiposService } from './services/equipos.service';
import { SolicitudesService } from './services/solicitudes.service';
import { LotesService } from './services/lotes.service';
import { EstadoService } from './services/estado.service';
import { BitacoraService } from './services/bitacora.service';
import { ListasRepository } from './repositories/listas.repository';
import { PersonasRepository } from './repositories/personas.repository';
import { InventarioRepository } from './repositories/inventario.repository';
import { EquiposRepository } from './repositories/equipos.repository';
import { SolicitudesRepository } from './repositories/solicitudes.repository';
import { LotesRepository } from './repositories/lotes.repository';
import { RastroRepository } from './repositories/rastro.repository';
import { EstadoRepository } from './repositories/estado.repository';
import { BitacoraRepository } from './repositories/bitacora.repository';

@Module({
  controllers: [PropiedadesController],
  providers: [
    PropiedadesContexto,
    ConfiguracionService,
    InventarioService,
    EquiposService,
    SolicitudesService,
    LotesService,
    EstadoService,
    BitacoraService,
    ListasRepository,
    PersonasRepository,
    InventarioRepository,
    EquiposRepository,
    SolicitudesRepository,
    LotesRepository,
    RastroRepository,
    EstadoRepository,
    BitacoraRepository,
  ],
})
export class PropiedadesModule {}

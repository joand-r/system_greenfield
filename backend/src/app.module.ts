import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { DatabaseModule } from './database/database.module';
import { AuthModule } from './modules/auth/auth.module';
import { ActivosModule } from './modules/activos/activos/activos.module';
import { LugaresModule } from './modules/activos/lugares/lugares.module';
import { MarcasModule } from './modules/activos/marcas/marcas.module';
import { ProveedoresModule } from './modules/activos/proveedores/proveedores.module';
import { MovimientosModule } from './modules/activos/movimientos/movimientos.module';
import { LineasModule } from './modules/telefonia/lineas/lineas.module';
import { PersonalModule } from './modules/organizacion/personal/personal.module';
import { OrganizacionModule } from './modules/organizacion/organizacion/organizacion.module';
import { TrialsModule } from './modules/trials/trials.module';
import { CatalogosModule } from './modules/administracion/catalogos/catalogos.module';
import { ControlVehicularModule } from './modules/vehiculos/control-vehicular/control-vehicular.module';
import { InformacionVehicularModule } from './modules/vehiculos/informacion-vehicular/informacion-vehicular.module';
import { DashboardModule } from './modules/inicio/dashboard/dashboard.module';
import { NotificacionesModule } from './modules/inicio/notificaciones/notificaciones.module';
import { SolicitudesMantenimientoModule } from './modules/vehiculos/solicitudes-mantenimiento/solicitudes-mantenimiento.module';
import { CatalogosVehiculoModule } from './modules/vehiculos/catalogos-vehiculo/catalogos-vehiculo.module';
import { PermisosModule } from './modules/administracion/permisos/permisos.module';
import { SuperadminModule } from './modules/administracion/superadmin/superadmin.module';
import { UploadModule } from './modules/upload/upload.module';
import { TelefoniaModule } from './modules/telefonia/telefonia/telefonia.module';
import { PlanesModule } from './modules/telefonia/planes/planes.module';
import { ComentariosModule } from './modules/inicio/comentarios/comentarios.module';
import { UsuariosComercialesModule } from './modules/administracion/usuarios-comerciales/usuarios-comerciales.module';
import { CajaChicaModule } from './modules/caja-chica/caja-chica.module';
import { PropiedadesModule } from './modules/propiedades/propiedades.module';
import { RecepcionModule } from './modules/recepcion/recepcion.module';
import { KilometrajeModule } from './modules/vehiculos/kilometraje/kilometraje.module';
import { HealthController } from './health.controller';

@Module({
  controllers: [HealthController],
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env.local', '.env'],
    }),
    DatabaseModule,
    AuthModule,
    ActivosModule,
    LugaresModule,
    MarcasModule,
    ProveedoresModule,
    MovimientosModule,
    LineasModule,
    PersonalModule,
    OrganizacionModule,
    TrialsModule,
    CatalogosModule,
    SuperadminModule,
    PermisosModule,
    ControlVehicularModule,
    InformacionVehicularModule,
    NotificacionesModule,
    DashboardModule,
    SolicitudesMantenimientoModule,
    CatalogosVehiculoModule,
    UploadModule,
    TelefoniaModule,
    PlanesModule,
    ComentariosModule,
    UsuariosComercialesModule,
    CajaChicaModule,
    PropiedadesModule,
    RecepcionModule,
    KilometrajeModule,
  ],
})
export class AppModule {}

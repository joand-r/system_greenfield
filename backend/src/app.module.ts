import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { DatabaseModule } from './database/database.module';
import { AuthModule } from './modules/auth/auth.module';
import { ActivosModule } from './modules/activos/activos.module';
import { LugaresModule } from './modules/lugares/lugares.module';
import { MarcasModule } from './modules/marcas/marcas.module';
import { ProveedoresModule } from './modules/proveedores/proveedores.module';
import { MovimientosModule } from './modules/movimientos/movimientos.module';
import { LineasModule } from './modules/lineas/lineas.module';
import { PersonalModule } from './modules/personal/personal.module';
import { OrganizacionModule } from './modules/organizacion/organizacion.module';
import { TrialsModule } from './modules/trials/trials.module';
import { CatalogosModule } from './modules/catalogos/catalogos.module';
import { ControlVehicularModule } from './modules/control-vehicular/control-vehicular.module';
import { InformacionVehicularModule } from './modules/informacion-vehicular/informacion-vehicular.module';
import { DashboardModule } from './modules/dashboard/dashboard.module';
import { NotificacionesModule } from './modules/notificaciones/notificaciones.module';
import { SolicitudesMantenimientoModule } from './modules/solicitudes-mantenimiento/solicitudes-mantenimiento.module';
import { CatalogosVehiculoModule } from './modules/catalogos-vehiculo/catalogos-vehiculo.module';
import { PermisosModule } from './modules/permisos/permisos.module';
import { SuperadminModule } from './modules/superadmin/superadmin.module';
import { UploadModule } from './modules/upload/upload.module';
import { TelefoniaModule } from './modules/telefonia/telefonia.module';
import { PlanesModule } from './modules/planes/planes.module';
import { ComentariosModule } from './modules/comentarios/comentarios.module';
import { UsuariosComercialesModule } from './modules/usuarios-comerciales/usuarios-comerciales.module';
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
  ],
})
export class AppModule {}

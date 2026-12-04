import { BotonRegresar } from '@/components/ui/BotonRegresar';
import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { LoginPage } from '../pages/auth/LoginPage';
import { HomePage } from '../pages/inicio/HomePage';
import { AdminLayout } from '../layouts/AdminLayout';
import { ProtectedRoute } from '../components/ui/ProtectedRoute';
import { ModuloRoute, InicioAdmin } from '../components/ui/ModuloRoute';

// Admin Pages
import { PanelPage } from '../pages/inicio/PanelPage';
import { TrialsInicioPage } from '../pages/trials/TrialsInicioPage';
import { TrialsConfiguracionPage } from '../pages/trials/TrialsConfiguracionPage';
import { CatalogoPage } from '../pages/administracion/CatalogoPage';
import { VscAccount } from 'react-icons/vsc';
import { PanelModuloPage } from '../pages/inicio/PanelModuloPage';
import { ControlVehicularPage } from '../pages/vehiculos/ControlVehicularPage';
import { VehiculoControlPage } from '../pages/vehiculos/VehiculoControlPage';
import { RegistrarEntregaPage } from '../pages/vehiculos/RegistrarEntregaPage';
import { RegistrarBajaPage } from '../pages/activos/RegistrarBajaPage';
import { PoliticasVehiculosPage } from '../pages/vehiculos/PoliticasVehiculosPage';
import { VehiculosHubPage } from '../pages/vehiculos/VehiculosHubPage';
import { InformacionVehicularPage } from '../pages/vehiculos/InformacionVehicularPage';
import { VehiculoInformacionPage } from '../pages/vehiculos/VehiculoInformacionPage';
import { RegistrarActividadVehicularPage } from '../pages/vehiculos/RegistrarActividadVehicularPage';
import { ActividadVehicularDetallePage } from '../pages/vehiculos/ActividadVehicularDetallePage';
import { CatalogoVehiculoPage } from '../pages/vehiculos/CatalogoVehiculoPage';
import { ActivosPage } from '../pages/activos/ActivosPage';
import { RegistrarActivoPage } from '../pages/activos/RegistrarActivoPage';
import { LineasPage } from '../pages/telefonia/LineasPage';
import { RegistrarLineaPage } from '../pages/telefonia/RegistrarLineaPage';
import { CelularesPage } from '../pages/telefonia/CelularesPage';
import { PlanesPage } from '../pages/telefonia/PlanesPage';
import { TelefoniasPage } from '../pages/telefonia/TelefoniasPage';
import { PersonalPage } from '../pages/organizacion/PersonalPage';
import { DepartamentosPage } from '../pages/organizacion/DepartamentosPage';
import { LugaresPage } from '../pages/activos/LugaresPage';
import { MarcasPage } from '../pages/activos/MarcasPage';
import { ProveedoresPage } from '../pages/activos/ProveedoresPage';
import { MovimientosPage } from '../pages/activos/MovimientosPage';
import { RegistrarMovimientoPage } from '../pages/activos/RegistrarMovimientoPage';
import { SolicitudesVehicularPage } from '../pages/vehiculos/SolicitudesVehicularPage';
import { RegistrarIncidenciaPage } from '../pages/vehiculos/RegistrarIncidenciaPage';
import { ReporteDetalleCamionetasPage } from '../pages/vehiculos/ReporteDetalleCamionetasPage';
import { SolicitudDetallePage } from '../pages/vehiculos/SolicitudDetallePage';
import { MiVehiculoPage } from '../pages/vehiculos/MiVehiculoPage';
import { MiVehiculoDetallePage } from '../pages/vehiculos/MiVehiculoDetallePage';
import { SolicitudMantenimientoPage } from '../pages/vehiculos/SolicitudMantenimientoPage';
import { DashboardPage } from '../pages/inicio/DashboardPage';
import { DashboardVehiculosPage } from '../pages/vehiculos/DashboardVehiculosPage';
import { SuperadminPage } from '../pages/administracion/SuperadminPage';
import { UsuariosComercialesPage } from '../pages/administracion/UsuariosComercialesPage';

export const AppRoutes: React.FC = () => {
  return (
    <Routes>
      {/* Página de inicio pública */}
      <Route path="/" element={<HomePage />} />

      {/* Ruta pública de Autenticación */}
      <Route path="/signin" element={<LoginPage />} />

      {/* Rutas Privadas dentro del Layout Administrativo */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute>
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        {/* Cada módulo exige su permiso de la matriz (ver config/accesos.ts) */}
        <Route element={<ModuloRoute />}>
          <Route index element={<InicioAdmin />} />
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="dashboard/vehiculos" element={<DashboardVehiculosPage />} />
          <Route path="panel" element={<PanelPage />} />
          <Route path="panel/vehiculos" element={<VehiculosHubPage />} />
          <Route path="panel/vehiculos/control" element={<ControlVehicularPage />} />
          <Route path="panel/vehiculos/control/registrar" element={<RegistrarActividadVehicularPage />} />
          <Route path="panel/vehiculos/control/entrega" element={<RegistrarEntregaPage />} />
          <Route path="panel/vehiculos/control/baja" element={<RegistrarBajaPage />} />
          <Route path="panel/vehiculos/control/incidencia" element={<RegistrarIncidenciaPage />} />
          <Route path="panel/vehiculos/control/politicas" element={<PoliticasVehiculosPage />} />
          <Route path="panel/vehiculos/control/actividad/:id" element={<ActividadVehicularDetallePage />} />
          <Route path="panel/vehiculos/control/solicitudes" element={<SolicitudesVehicularPage />} />
          <Route path="panel/vehiculos/control/reportes/detalle-camionetas" element={<ReporteDetalleCamionetasPage />} />
          <Route path="panel/vehiculos/control/solicitud/:id" element={<SolicitudDetallePage />} />
          <Route path="panel/vehiculos/control/:id" element={<VehiculoControlPage />} />
          <Route path="panel/vehiculos/info" element={<InformacionVehicularPage />} />
          <Route path="panel/vehiculos/info/:id" element={<VehiculoInformacionPage />} />
          <Route path="panel/mi-vehiculo" element={<MiVehiculoPage />} />
          <Route path="panel/mi-vehiculo/:id" element={<MiVehiculoDetallePage />} />
          <Route path="panel/mi-vehiculo/:id/solicitud" element={<SolicitudMantenimientoPage />} />
          <Route path="panel/:modulo" element={<PanelModuloPage />} />
        
          {/* Activos */}
          <Route path="activos" element={<ActivosPage />} />
          <Route path="activos/registrar" element={<RegistrarActivoPage />} />
        
          {/* Líneas y Telecomunicaciones */}
          <Route path="lineas" element={<LineasPage />} />
          <Route path="lineas/registrar" element={<RegistrarLineaPage />} />
          <Route path="lineas/celulares" element={<CelularesPage />} />
          <Route path="lineas/planes" element={<PlanesPage />} />
          <Route path="lineas/telefonias" element={<TelefoniasPage />} />
          <Route path="personal" element={<PersonalPage />} />
          <Route path="departamentos" element={<DepartamentosPage />} />
          <Route path="lineas/personal" element={<Navigate to="/admin/personal" replace />} />
        
          {/* Trials: mapa del center */}
          <Route path="trials" element={<TrialsInicioPage />} />
          <Route path="clientes" element={<CatalogoPage clave="clientes" regresarA="/admin/panel" icono={VscAccount} />} />
          <Route path="usuarios-comerciales" element={<UsuariosComercialesPage />} />
          <Route path="trials/configuracion" element={<TrialsConfiguracionPage />} />

          {/* Catálogos */}
          <Route path="lugares" element={<LugaresPage />} />
          <Route path="marcas" element={<MarcasPage />} />
          <Route path="accesorios" element={<CatalogoVehiculoPage catalogo="accesorios" />} />
          <Route path="tipos-mantenimiento" element={<CatalogoVehiculoPage catalogo="tipos-mantenimiento" />} />
          <Route path="talleres" element={<CatalogoVehiculoPage catalogo="talleres" />} />
          <Route path="proveedores" element={<ProveedoresPage />} />
        
          {/* Movimientos */}
          <Route path="movimientos" element={<MovimientosPage />} />
          <Route path="movimientos/registrar" element={<RegistrarMovimientoPage />} />
        </Route>

        {/* Superadmin (solo administradores) */}
        <Route
          path="superadmin"
          element={
            <ProtectedRoute adminOnly>
              <SuperadminPage />
            </ProtectedRoute>
          }
        />
      </Route>

      {/* Fallback 404 */}
      <Route
        path="*"
        element={
          <div className="flex h-screen w-full flex-col items-center justify-center gap-4 bg-gray-light dark:bg-bg-color-dark font-fruitela">
            <h1 className="text-4xl font-bold text-primary dark:text-white">404</h1>
            <p className="text-sm font-semibold text-body-color dark:text-body-color-dark">
              Página no encontrada
            </p>
            <BotonRegresar a="/" destino="la página de inicio" />
          </div>
        }
      />
    </Routes>
  );
};

export default AppRoutes;

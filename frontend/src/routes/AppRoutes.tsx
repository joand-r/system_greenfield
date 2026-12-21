import { BotonRegresar } from '@/components/ui/BotonRegresar';
import React from 'react';
import { Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { LoginPage } from '../pages/auth/LoginPage';
import { HomePage } from '../pages/inicio/HomePage';
import { AdminLayout } from '../layouts/AdminLayout';
import { ProtectedRoute } from '../components/ui/ProtectedRoute';
import { ModuloRoute, InicioAdmin } from '../components/ui/ModuloRoute';

// Admin Pages
import { PanelPage } from '../pages/inicio/PanelPage';
import { TrialsInicioPage } from '../pages/trials/TrialsInicioPage';
import { TrialsConfiguracionPage } from '../pages/trials/TrialsConfiguracionPage';
import { PanelModuloPage } from '../pages/inicio/PanelModuloPage';
import { ControlVehicularPage } from '../pages/vehiculos/control/ControlVehicularPage';
import { ControlGeneralPage } from '../pages/vehiculos/control/ControlGeneralPage';
import { VehiculoControlPage } from '../pages/vehiculos/control/VehiculoControlPage';
import { RegistrarEntregaPage } from '../pages/vehiculos/registro/RegistrarEntregaPage';
import { RegistrarBajaPage } from '../pages/activos/RegistrarBajaPage';
import { PoliticasVehiculosPage } from '../pages/vehiculos/informacion/PoliticasVehiculosPage';
import { VehiculosInicioPage } from '../pages/vehiculos/inicio/VehiculosInicioPage';
import { InformacionVehicularPage } from '../pages/vehiculos/informacion/InformacionVehicularPage';
import { VehiculoInformacionPage } from '../pages/vehiculos/informacion/VehiculoInformacionPage';
import { RegistrarActividadVehicularPage } from '../pages/vehiculos/registro/RegistrarActividadVehicularPage';
import { NuevoMantenimientoPage } from '../pages/vehiculos/solicitudes/NuevoMantenimientoPage';
import { ActividadVehicularDetallePage } from '../pages/vehiculos/control/ActividadVehicularDetallePage';
import { ActivosPage } from '../pages/activos/ActivosPage';
import { RegistrarActivoPage } from '../pages/activos/RegistrarActivoPage';
import { LineasPage } from '../pages/telefonia/LineasPage';
import { RegistrarLineaPage } from '../pages/telefonia/RegistrarLineaPage';
import { CelularesPage } from '../pages/telefonia/CelularesPage';
import { PlanesPage } from '../pages/telefonia/PlanesPage';
import { TelefoniasPage } from '../pages/telefonia/TelefoniasPage';
import { MovimientosPage } from '../pages/activos/MovimientosPage';
import { RegistrarMovimientoPage } from '../pages/activos/RegistrarMovimientoPage';
import { SolicitudesVehicularPage } from '../pages/vehiculos/solicitudes/SolicitudesVehicularPage';
import { RegistrarIncidenciaPage } from '../pages/vehiculos/registro/RegistrarIncidenciaPage';
import { ReporteDetalleCamionetasPage } from '../pages/vehiculos/reportes/ReporteDetalleCamionetasPage';
import { SolicitudDetallePage } from '../pages/vehiculos/solicitudes/SolicitudDetallePage';
import { MiVehiculoPage } from '../pages/vehiculos/mi-vehiculo/MiVehiculoPage';
import { MiVehiculoDetallePage } from '../pages/vehiculos/mi-vehiculo/MiVehiculoDetallePage';
import { SolicitudMantenimientoPage } from '../pages/vehiculos/solicitudes/SolicitudMantenimientoPage';
import { SuperadminPage } from '../pages/administracion/SuperadminPage';
import { GestionPage } from '../pages/administracion/GestionPage';
import { CajaChicaHubPage } from '../pages/cajaChica/CajaChicaHubPage';
import { RegistrarGastoPage } from '../pages/cajaChica/RegistrarGastoPage';
import { VerCajaChicaPage } from '../pages/cajaChica/VerCajaChicaPage';
import { ReposicionPage } from '../pages/cajaChica/ReposicionPage';
import { AlertasCajaPage } from '../pages/cajaChica/AlertasCajaPage';
import { CajasConfigPage } from '../pages/cajaChica/CajasConfigPage';
import { PropiedadesHubPage } from '../pages/propiedades/PropiedadesHubPage';
import { InventarioPage } from '../pages/propiedades/InventarioPage';
import { ItemsPage } from '../pages/propiedades/ItemsPage';
import { DepositosPage } from '../pages/propiedades/DepositosPage';
import { EntradasPage } from '../pages/propiedades/EntradasPage';
import { SalidasPage } from '../pages/propiedades/SalidasPage';
import { TraspasosPage } from '../pages/propiedades/TraspasosPage';
import { AjustesPage } from '../pages/propiedades/AjustesPage';
import { PedidosPage } from '../pages/propiedades/PedidosPage';
import { EquiposPage } from '../pages/propiedades/EquiposPage';
import { EquipoDetallePage } from '../pages/propiedades/EquipoDetallePage';
import { Equipos2Page } from '../pages/propiedades/Equipos2Page';
import { MantenimientoPage } from '../pages/propiedades/MantenimientoPage';
import { CombustiblePage } from '../pages/propiedades/CombustiblePage';
import { LotesPage } from '../pages/propiedades/LotesPage';
import { PatrimonioInicioPage } from '../pages/patrimonio/PatrimonioInicioPage';
import { DocumentosPage } from '../pages/patrimonio/DocumentosPage';
import { DocumentoDetallePage } from '../pages/patrimonio/DocumentoDetallePage';
import { DocumentoFormPage } from '../pages/patrimonio/DocumentoFormPage';
import { InmueblesPage } from '../pages/patrimonio/InmueblesPage';
import { InmuebleDetallePage } from '../pages/patrimonio/InmuebleDetallePage';
import { PadronesPage } from '../pages/patrimonio/PadronesPage';
import { ContratosPage } from '../pages/patrimonio/ContratosPage';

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
          {/* El dashboard de Vehículos ahora es el Inicio de Vehículos */}
          <Route path="dashboard" element={<Navigate to="/admin/panel" replace />} />
          <Route path="dashboard/vehiculos" element={<Navigate to="/admin/panel/vehiculos" replace />} />
          <Route path="panel" element={<PanelPage />} />
          <Route path="panel/vehiculos" element={<VehiculosInicioPage />} />
          <Route path="panel/vehiculos/control" element={<ControlVehicularPage />} />
          <Route path="panel/vehiculos/control-general" element={<ControlGeneralPage />} />
          <Route path="panel/vehiculos/control/registrar" element={<RegistrarActividadVehicularPage />} />
          <Route path="panel/vehiculos/control/mantenimiento/nuevo" element={<NuevoMantenimientoPage />} />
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
          <Route path="lineas/personal" element={<Navigate to="/admin/gestion/personal" replace />} />
        
          {/* Trials: mapa del center */}
          <Route path="trials" element={<TrialsInicioPage />} />
          <Route path="trials/configuracion" element={<TrialsConfiguracionPage />} />

          {/* Caja chica: mini dashboard, registrar gastos, ver la caja (con PDF) y reposición mensual */}
          <Route path="caja-chica" element={<CajaChicaHubPage />} />
          <Route path="caja-chica/registrar" element={<RegistrarGastoPage />} />
          <Route path="caja-chica/ver" element={<VerCajaChicaPage />} />
          <Route path="caja-chica/reposicion" element={<ReposicionPage />} />
          <Route path="caja-chica/alertas" element={<AlertasCajaPage />} />
          <Route path="caja-chica/cajas" element={<CajasConfigPage />} />

          {/* Propiedades: inventario, equipos, combustible y lotes (con submódulos) */}
          <Route path="propiedades" element={<PropiedadesHubPage />} />
          <Route path="propiedades/inventario" element={<InventarioPage />} />
          <Route path="propiedades/items" element={<ItemsPage />} />
          <Route path="propiedades/depositos" element={<DepositosPage />} />
          <Route path="propiedades/entradas" element={<EntradasPage />} />
          <Route path="propiedades/salidas" element={<SalidasPage />} />
          <Route path="propiedades/traspasos" element={<TraspasosPage />} />
          <Route path="propiedades/ajustes" element={<AjustesPage />} />
          <Route path="propiedades/pedidos" element={<PedidosPage />} />
          <Route path="propiedades/equipos" element={<EquiposPage />} />
          <Route path="propiedades/equipos/:id" element={<EquipoDetallePage />} />
          <Route path="propiedades/equipos-2" element={<Equipos2Page />} />
          <Route path="propiedades/equipos-2/:id" element={<EquipoDetallePage />} />
          <Route path="propiedades/mantenimiento" element={<MantenimientoPage />} />
          <Route path="propiedades/combustible" element={<CombustiblePage />} />
          <Route path="propiedades/lotes" element={<LotesPage />} />
          {/* La configuración de Propiedades ahora vive en Gestión */}
          <Route path="propiedades/configuracion" element={<Navigate to="/admin/gestion/listas-propiedades" replace />} />
          <Route path="propiedades/configuracion/personal" element={<Navigate to="/admin/gestion/personal-propiedades" replace />} />

          {/* Patrimonio: documentos sensibles (padrones, licencias, contratos, avalúos, marcas). Por ahora solo diseño, solo administrador */}
          <Route path="patrimonio" element={<ProtectedRoute adminOnly><Outlet /></ProtectedRoute>}>
            <Route index element={<PatrimonioInicioPage />} />
            <Route path="nuevo" element={<DocumentoFormPage />} />
            <Route path="documento/:id" element={<DocumentoDetallePage />} />
            <Route path="documento/:id/editar" element={<DocumentoFormPage />} />
            {/* Avalúos se ven por inmueble: la lista tiene un inmueble por fila y su ficha trae el historial */}
            <Route path="avaluos" element={<InmueblesPage />} />
            <Route path="inmueble/:id" element={<InmuebleDetallePage />} />
            <Route path="padrones" element={<PadronesPage />} />
            <Route path="contratos" element={<ContratosPage />} />
            <Route path="inmuebles" element={<Navigate to="/admin/patrimonio/avaluos" replace />} />
            <Route path=":lista" element={<DocumentosPage />} />
          </Route>

          {/* Gestión: los CRUDs básicos de todos los módulos en una sola página */}
          <Route path="gestion" element={<GestionPage />} />
          <Route path="gestion/:seccion" element={<GestionPage />} />
          {/* Direcciones antiguas de los catálogos: ahora viven dentro de Gestión */}
          {['personal', 'departamentos', 'clientes', 'usuarios-comerciales', 'lugares', 'marcas', 'accesorios', 'tipos-mantenimiento', 'talleres', 'proveedores'].map((slug) => (
            <Route key={slug} path={slug} element={<Navigate to={`/admin/gestion/${slug}`} replace />} />
          ))}
        
          {/* Movimientos */}
          <Route path="movimientos" element={<MovimientosPage />} />
          <Route path="movimientos/registrar" element={<RegistrarMovimientoPage />} />
        </Route>

        {/* Superadmin (solo administradores) */}
        <Route
          path="superadmin"
          element={
            <ProtectedRoute adminOnly>
              <Outlet />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="usuarios" replace />} />
          <Route path=":tab" element={<SuperadminPage />} />
        </Route>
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

import { BotonRegresar } from '@/components/ui/BotonRegresar';
import { Loading } from '../components/ui/Loading';
import React, { lazy, Suspense } from 'react';
import { Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { LoginPage } from '../pages/auth/LoginPage';
import { HomePage } from '../pages/inicio/HomePage';
import { AdminLayout } from '../layouts/AdminLayout';
import { ProtectedRoute } from './ProtectedRoute';
import { ModuloRoute, InicioAdmin } from './ModuloRoute';

const PanelPage = lazy(() => import('../pages/inicio/PanelPage').then((m) => ({ default: m.PanelPage })));
const TrialsInicioPage = lazy(() =>
  import('../pages/trials/TrialsInicioPage').then((m) => ({ default: m.TrialsInicioPage })),
);
const TrialsConfiguracionPage = lazy(() =>
  import('../pages/trials/TrialsConfiguracionPage').then((m) => ({ default: m.TrialsConfiguracionPage })),
);
const PanelModuloPage = lazy(() =>
  import('../pages/inicio/PanelModuloPage').then((m) => ({ default: m.PanelModuloPage })),
);
const ControlVehicularPage = lazy(() =>
  import('../pages/vehiculos/control/ControlVehicularPage').then((m) => ({ default: m.ControlVehicularPage })),
);
const AlertasMantenimientoPage = lazy(() =>
  import('../pages/vehiculos/alertas/AlertasMantenimientoPage').then((m) => ({ default: m.AlertasMantenimientoPage })),
);
const KilometrajePage = lazy(() =>
  import('../pages/vehiculos/kilometraje/KilometrajePage').then((m) => ({ default: m.KilometrajePage })),
);
const KilometrajeVehiculoPage = lazy(() =>
  import('../pages/vehiculos/kilometraje/KilometrajeVehiculoPage').then((m) => ({
    default: m.KilometrajeVehiculoPage,
  })),
);
const ReportesVehiculosPage = lazy(() =>
  import('../pages/vehiculos/reportes/ReportesVehiculosPage').then((m) => ({ default: m.ReportesVehiculosPage })),
);
const VehiculoControlPage = lazy(() =>
  import('../pages/vehiculos/control/VehiculoControlPage').then((m) => ({ default: m.VehiculoControlPage })),
);
const RegistrarEntregaPage = lazy(() =>
  import('../pages/vehiculos/registro/RegistrarEntregaPage').then((m) => ({ default: m.RegistrarEntregaPage })),
);
const RegistrarBajaPage = lazy(() =>
  import('../pages/activos/RegistrarBajaPage').then((m) => ({ default: m.RegistrarBajaPage })),
);
const PoliticasVehiculosPage = lazy(() =>
  import('../pages/vehiculos/informacion/PoliticasVehiculosPage').then((m) => ({ default: m.PoliticasVehiculosPage })),
);
const VehiculosInicioPage = lazy(() =>
  import('../pages/vehiculos/inicio/VehiculosInicioPage').then((m) => ({ default: m.VehiculosInicioPage })),
);
const InformacionVehicularPage = lazy(() =>
  import('../pages/vehiculos/informacion/InformacionVehicularPage').then((m) => ({
    default: m.InformacionVehicularPage,
  })),
);
const VehiculoInformacionPage = lazy(() =>
  import('../pages/vehiculos/informacion/VehiculoInformacionPage').then((m) => ({
    default: m.VehiculoInformacionPage,
  })),
);
const RegistrarActividadVehicularPage = lazy(() =>
  import('../pages/vehiculos/registro/RegistrarActividadVehicularPage').then((m) => ({
    default: m.RegistrarActividadVehicularPage,
  })),
);
const NuevoMantenimientoPage = lazy(() =>
  import('../pages/vehiculos/solicitudes/NuevoMantenimientoPage').then((m) => ({ default: m.NuevoMantenimientoPage })),
);
const ActividadVehicularDetallePage = lazy(() =>
  import('../pages/vehiculos/control/ActividadVehicularDetallePage').then((m) => ({
    default: m.ActividadVehicularDetallePage,
  })),
);
const InicioActivosPage = lazy(() =>
  import('../pages/activos/InicioActivosPage').then((m) => ({ default: m.InicioActivosPage })),
);
const ReportesActivosPage = lazy(() =>
  import('../pages/activos/ReportesActivosPage').then((m) => ({ default: m.ReportesActivosPage })),
);
const InicioLineasPage = lazy(() =>
  import('../pages/telefonia/InicioLineasPage').then((m) => ({ default: m.InicioLineasPage })),
);
const ReportesLineasPage = lazy(() =>
  import('../pages/telefonia/ReportesLineasPage').then((m) => ({ default: m.ReportesLineasPage })),
);
const ActivosPage = lazy(() => import('../pages/activos/ActivosPage').then((m) => ({ default: m.ActivosPage })));
const RegistrarActivoPage = lazy(() =>
  import('../pages/activos/RegistrarActivoPage').then((m) => ({ default: m.RegistrarActivoPage })),
);
const LineasPage = lazy(() => import('../pages/telefonia/LineasPage').then((m) => ({ default: m.LineasPage })));
const RegistrarLineaPage = lazy(() =>
  import('../pages/telefonia/RegistrarLineaPage').then((m) => ({ default: m.RegistrarLineaPage })),
);
const CelularesPage = lazy(() =>
  import('../pages/telefonia/CelularesPage').then((m) => ({ default: m.CelularesPage })),
);
const PlanesPage = lazy(() => import('../pages/telefonia/PlanesPage').then((m) => ({ default: m.PlanesPage })));
const TelefoniasPage = lazy(() =>
  import('../pages/telefonia/TelefoniasPage').then((m) => ({ default: m.TelefoniasPage })),
);
const MovimientosPage = lazy(() =>
  import('../pages/activos/MovimientosPage').then((m) => ({ default: m.MovimientosPage })),
);
const RegistrarMovimientoPage = lazy(() =>
  import('../pages/activos/RegistrarMovimientoPage').then((m) => ({ default: m.RegistrarMovimientoPage })),
);
const SolicitudesVehicularPage = lazy(() =>
  import('../pages/vehiculos/solicitudes/SolicitudesVehicularPage').then((m) => ({
    default: m.SolicitudesVehicularPage,
  })),
);
const RegistrarIncidenciaPage = lazy(() =>
  import('../pages/vehiculos/registro/RegistrarIncidenciaPage').then((m) => ({ default: m.RegistrarIncidenciaPage })),
);
const SolicitudDetallePage = lazy(() =>
  import('../pages/vehiculos/solicitudes/SolicitudDetallePage').then((m) => ({ default: m.SolicitudDetallePage })),
);
const MiVehiculoPage = lazy(() =>
  import('../pages/vehiculos/miVehiculo/MiVehiculoPage').then((m) => ({ default: m.MiVehiculoPage })),
);
const MiVehiculoDetallePage = lazy(() =>
  import('../pages/vehiculos/miVehiculo/MiVehiculoDetallePage').then((m) => ({ default: m.MiVehiculoDetallePage })),
);
const SolicitudMantenimientoPage = lazy(() =>
  import('../pages/vehiculos/solicitudes/SolicitudMantenimientoPage').then((m) => ({
    default: m.SolicitudMantenimientoPage,
  })),
);
const SuperadminPage = lazy(() =>
  import('../pages/administracion/SuperadminPage').then((m) => ({ default: m.SuperadminPage })),
);
const GestionPage = lazy(() => import('../pages/administracion/GestionPage').then((m) => ({ default: m.GestionPage })));
const CajaChicaHubPage = lazy(() =>
  import('../pages/cajaChica/CajaChicaHubPage').then((m) => ({ default: m.CajaChicaHubPage })),
);
const RegistrarGastoPage = lazy(() =>
  import('../pages/cajaChica/RegistrarGastoPage').then((m) => ({ default: m.RegistrarGastoPage })),
);
const VerCajaChicaPage = lazy(() =>
  import('../pages/cajaChica/VerCajaChicaPage').then((m) => ({ default: m.VerCajaChicaPage })),
);
const ReposicionPage = lazy(() =>
  import('../pages/cajaChica/ReposicionPage').then((m) => ({ default: m.ReposicionPage })),
);
const AlertasCajaPage = lazy(() =>
  import('../pages/cajaChica/AlertasCajaPage').then((m) => ({ default: m.AlertasCajaPage })),
);
const CajasConfigPage = lazy(() =>
  import('../pages/cajaChica/CajasConfigPage').then((m) => ({ default: m.CajasConfigPage })),
);
const PropiedadesHubPage = lazy(() =>
  import('../pages/propiedades/PropiedadesHubPage').then((m) => ({ default: m.PropiedadesHubPage })),
);
const InventarioPage = lazy(() =>
  import('../pages/propiedades/InventarioPage').then((m) => ({ default: m.InventarioPage })),
);
const ItemsPage = lazy(() => import('../pages/propiedades/ItemsPage').then((m) => ({ default: m.ItemsPage })));
const DepositosPage = lazy(() =>
  import('../pages/propiedades/DepositosPage').then((m) => ({ default: m.DepositosPage })),
);
const EntradasPage = lazy(() => import('../pages/propiedades/EntradasPage').then((m) => ({ default: m.EntradasPage })));
const SalidasPage = lazy(() => import('../pages/propiedades/SalidasPage').then((m) => ({ default: m.SalidasPage })));
const TraspasosPage = lazy(() =>
  import('../pages/propiedades/TraspasosPage').then((m) => ({ default: m.TraspasosPage })),
);
const AjustesPage = lazy(() => import('../pages/propiedades/AjustesPage').then((m) => ({ default: m.AjustesPage })));
const EquiposPage = lazy(() => import('../pages/propiedades/EquiposPage').then((m) => ({ default: m.EquiposPage })));
const EquipoDetallePage = lazy(() =>
  import('../pages/propiedades/EquipoDetallePage').then((m) => ({ default: m.EquipoDetallePage })),
);
const Equipos2Page = lazy(() => import('../pages/propiedades/Equipos2Page').then((m) => ({ default: m.Equipos2Page })));
const MantenimientoPage = lazy(() =>
  import('../pages/propiedades/MantenimientoPage').then((m) => ({ default: m.MantenimientoPage })),
);
const SolicitudesPage = lazy(() =>
  import('../pages/propiedades/SolicitudesPage').then((m) => ({ default: m.SolicitudesPage })),
);
const BandejaSolicitudesPage = lazy(() =>
  import('../pages/propiedades/BandejaSolicitudesPage').then((m) => ({ default: m.BandejaSolicitudesPage })),
);
const BitacoraPropiedadPage = lazy(() =>
  import('../pages/propiedades/BitacoraPropiedadPage').then((m) => ({ default: m.BitacoraPropiedadPage })),
);
const ReportesPropiedadPage = lazy(() =>
  import('../pages/propiedades/ReportesPropiedadPage').then((m) => ({ default: m.ReportesPropiedadPage })),
);
const CombustiblePage = lazy(() =>
  import('../pages/propiedades/CombustiblePage').then((m) => ({ default: m.CombustiblePage })),
);
const LotesPage = lazy(() => import('../pages/propiedades/LotesPage').then((m) => ({ default: m.LotesPage })));
const ContactosPage = lazy(() =>
  import('../pages/recepcion/ContactosPage').then((m) => ({ default: m.ContactosPage })),
);
const PersonalPage = lazy(() => import('../pages/recepcion/PersonalPage').then((m) => ({ default: m.PersonalPage })));
const InicioRecepcionPage = lazy(() =>
  import('../pages/recepcion/InicioRecepcionPage').then((m) => ({ default: m.InicioRecepcionPage })),
);
const DocumentosRecepcionPage = lazy(() =>
  import('../pages/recepcion/DocumentosPage').then((m) => ({ default: m.DocumentosPage })),
);
const StockPage = lazy(() => import('../pages/recepcion/StockPage').then((m) => ({ default: m.StockPage })));
const EntradasOficinaPage = lazy(() =>
  import('../pages/recepcion/MovimientosOficinaPage').then((m) => ({ default: m.EntradasOficinaPage })),
);
const SalidasOficinaPage = lazy(() =>
  import('../pages/recepcion/MovimientosOficinaPage').then((m) => ({ default: m.SalidasOficinaPage })),
);
const ReportesRecepcionPage = lazy(() =>
  import('../pages/recepcion/ReportesRecepcionPage').then((m) => ({ default: m.ReportesRecepcionPage })),
);
const PatrimonioInicioPage = lazy(() =>
  import('../pages/patrimonio/PatrimonioInicioPage').then((m) => ({ default: m.PatrimonioInicioPage })),
);
const DocumentosPage = lazy(() =>
  import('../pages/patrimonio/DocumentosPage').then((m) => ({ default: m.DocumentosPage })),
);
const DocumentoDetallePage = lazy(() =>
  import('../pages/patrimonio/DocumentoDetallePage').then((m) => ({ default: m.DocumentoDetallePage })),
);
const DocumentoFormPage = lazy(() =>
  import('../pages/patrimonio/DocumentoFormPage').then((m) => ({ default: m.DocumentoFormPage })),
);
const InmueblesPage = lazy(() =>
  import('../pages/patrimonio/InmueblesPage').then((m) => ({ default: m.InmueblesPage })),
);
const InmuebleDetallePage = lazy(() =>
  import('../pages/patrimonio/InmuebleDetallePage').then((m) => ({ default: m.InmuebleDetallePage })),
);
const PadronesPage = lazy(() => import('../pages/patrimonio/PadronesPage').then((m) => ({ default: m.PadronesPage })));
const ContratosPage = lazy(() =>
  import('../pages/patrimonio/ContratosPage').then((m) => ({ default: m.ContratosPage })),
);

export const AppRoutes: React.FC = () => {
  return (
    <Suspense fallback={<Loading />}>
      <Routes>
        <Route path="/" element={<HomePage />} />

        <Route path="/signin" element={<LoginPage />} />

        <Route
          path="/admin"
          element={
            <ProtectedRoute>
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          <Route element={<ModuloRoute />}>
            <Route index element={<InicioAdmin />} />
            <Route path="dashboard" element={<Navigate to="/admin/panel" replace />} />
            <Route path="dashboard/vehiculos" element={<Navigate to="/admin/panel/vehiculos" replace />} />
            <Route path="panel" element={<PanelPage />} />
            <Route path="panel/vehiculos" element={<VehiculosInicioPage />} />
            <Route path="panel/vehiculos/control" element={<ControlVehicularPage />} />
            <Route
              path="panel/vehiculos/control-general"
              element={<Navigate to="/admin/panel/vehiculos/reportes" replace />}
            />
            <Route path="panel/vehiculos/alertas" element={<AlertasMantenimientoPage />} />
            <Route path="panel/vehiculos/kilometraje" element={<KilometrajePage />} />
            <Route path="panel/vehiculos/kilometraje/:id" element={<KilometrajeVehiculoPage />} />
            <Route path="panel/vehiculos/reportes" element={<ReportesVehiculosPage />} />
            <Route
              path="panel/vehiculos/reportes/control-general"
              element={<Navigate to="/admin/panel/vehiculos/reportes" replace />}
            />
            <Route
              path="panel/vehiculos/reportes/detalle-camionetas"
              element={<Navigate to="/admin/panel/vehiculos/reportes" replace />}
            />
            <Route path="panel/vehiculos/control/registrar" element={<RegistrarActividadVehicularPage />} />
            <Route path="panel/vehiculos/control/mantenimiento/nuevo" element={<NuevoMantenimientoPage />} />
            <Route path="panel/vehiculos/control/entrega" element={<RegistrarEntregaPage />} />
            <Route path="panel/vehiculos/control/baja" element={<RegistrarBajaPage />} />
            <Route path="panel/vehiculos/control/incidencia" element={<RegistrarIncidenciaPage />} />
            <Route path="panel/vehiculos/control/politicas" element={<PoliticasVehiculosPage />} />
            <Route path="panel/vehiculos/control/actividad/:id" element={<ActividadVehicularDetallePage />} />
            <Route path="panel/vehiculos/control/solicitudes" element={<SolicitudesVehicularPage />} />
            <Route
              path="panel/vehiculos/control/reportes/detalle-camionetas"
              element={<Navigate to="/admin/panel/vehiculos/reportes" replace />}
            />
            <Route path="panel/vehiculos/control/solicitud/:id" element={<SolicitudDetallePage />} />
            <Route path="panel/vehiculos/control/:id" element={<VehiculoControlPage />} />
            <Route path="panel/vehiculos/info" element={<InformacionVehicularPage />} />
            <Route path="panel/vehiculos/info/:id" element={<VehiculoInformacionPage />} />
            <Route path="panel/mi-vehiculo" element={<MiVehiculoPage />} />
            <Route path="panel/mi-vehiculo/:id" element={<MiVehiculoDetallePage />} />
            <Route path="panel/mi-vehiculo/:id/solicitud" element={<SolicitudMantenimientoPage />} />
            <Route path="panel/:modulo" element={<PanelModuloPage />} />

            <Route path="activos/inicio" element={<InicioActivosPage />} />
            <Route path="activos/reportes" element={<ReportesActivosPage />} />
            <Route
              path="activos/panel"
              element={<PanelModuloPage modulo="activos" regresarA="/admin/activos/inicio" />}
            />
            <Route path="activos" element={<ActivosPage />} />
            <Route path="activos/registrar" element={<RegistrarActivoPage />} />

            <Route path="lineas/inicio" element={<InicioLineasPage />} />
            <Route path="lineas/reportes" element={<ReportesLineasPage />} />
            <Route path="lineas" element={<LineasPage />} />
            <Route path="lineas/registrar" element={<RegistrarLineaPage />} />
            <Route path="lineas/celulares" element={<CelularesPage />} />
            <Route path="lineas/planes" element={<PlanesPage />} />
            <Route path="lineas/telefonias" element={<TelefoniasPage />} />
            <Route path="lineas/personal" element={<Navigate to="/admin/gestion/personal" replace />} />

            <Route path="trials" element={<TrialsInicioPage />} />
            <Route path="trials/configuracion" element={<TrialsConfiguracionPage />} />

            <Route path="caja-chica" element={<CajaChicaHubPage />} />
            <Route path="caja-chica/registrar" element={<RegistrarGastoPage />} />
            <Route path="caja-chica/ver" element={<VerCajaChicaPage />} />
            <Route path="caja-chica/reposicion" element={<ReposicionPage />} />
            <Route path="caja-chica/alertas" element={<AlertasCajaPage />} />
            <Route path="caja-chica/cajas" element={<CajasConfigPage />} />

            <Route path="propiedades" element={<PropiedadesHubPage />} />
            <Route path="propiedades/inventario" element={<InventarioPage />} />
            <Route path="propiedades/items" element={<ItemsPage />} />
            <Route path="propiedades/depositos" element={<DepositosPage />} />
            <Route path="propiedades/entradas" element={<EntradasPage />} />
            <Route path="propiedades/salidas" element={<SalidasPage />} />
            <Route path="propiedades/traspasos" element={<TraspasosPage />} />
            <Route path="propiedades/ajustes" element={<AjustesPage />} />
            <Route path="propiedades/equipos" element={<EquiposPage />} />
            <Route path="propiedades/equipos/:id" element={<EquipoDetallePage />} />
            <Route path="propiedades/equipos-2" element={<Equipos2Page />} />
            <Route path="propiedades/equipos-2/:id" element={<EquipoDetallePage />} />
            <Route path="propiedades/mantenimiento" element={<MantenimientoPage />} />
            <Route path="propiedades/solicitudes" element={<SolicitudesPage />} />
            <Route path="propiedades/solicitudes/bandeja" element={<BandejaSolicitudesPage />} />
            <Route path="propiedades/bitacora" element={<BitacoraPropiedadPage />} />
            <Route path="propiedades/reportes" element={<ReportesPropiedadPage />} />
            <Route path="propiedades/combustible" element={<CombustiblePage />} />
            <Route path="propiedades/lotes" element={<LotesPage />} />

            <Route path="recepcion" element={<InicioRecepcionPage />} />
            <Route path="recepcion/documentos" element={<DocumentosRecepcionPage />} />
            <Route path="recepcion/inventario" element={<StockPage />} />
            <Route path="recepcion/inventario/entradas" element={<EntradasOficinaPage />} />
            <Route path="recepcion/inventario/salidas" element={<SalidasOficinaPage />} />
            <Route path="recepcion/reportes" element={<ReportesRecepcionPage />} />
            <Route path="recepcion/personal" element={<PersonalPage />} />
            <Route path="recepcion/contactos" element={<ContactosPage />} />
            <Route
              path="propiedades/configuracion"
              element={<Navigate to="/admin/gestion/listas-propiedades" replace />}
            />
            <Route
              path="propiedades/configuracion/personal"
              element={<Navigate to="/admin/gestion/personal-propiedades" replace />}
            />

            <Route
              path="patrimonio"
              element={
                <ProtectedRoute adminOnly>
                  <Outlet />
                </ProtectedRoute>
              }
            >
              <Route index element={<PatrimonioInicioPage />} />
              <Route path="nuevo" element={<DocumentoFormPage />} />
              <Route path="documento/:id" element={<DocumentoDetallePage />} />
              <Route path="documento/:id/editar" element={<DocumentoFormPage />} />
              <Route path="avaluos" element={<InmueblesPage />} />
              <Route path="inmueble/:id" element={<InmuebleDetallePage />} />
              <Route path="padrones" element={<PadronesPage />} />
              <Route path="contratos" element={<ContratosPage />} />
              <Route path="inmuebles" element={<Navigate to="/admin/patrimonio/avaluos" replace />} />
              <Route path=":lista" element={<DocumentosPage />} />
            </Route>

            <Route path="gestion" element={<GestionPage />} />
            <Route path="gestion/:seccion" element={<GestionPage />} />
            {[
              'personal',
              'departamentos',
              'clientes',
              'usuarios-comerciales',
              'lugares',
              'marcas',
              'accesorios',
              'tipos-mantenimiento',
              'talleres',
              'proveedores',
            ].map((slug) => (
              <Route key={slug} path={slug} element={<Navigate to={`/admin/gestion/${slug}`} replace />} />
            ))}

            <Route path="movimientos" element={<MovimientosPage />} />
            <Route path="movimientos/registrar" element={<RegistrarMovimientoPage />} />
          </Route>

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

        <Route
          path="*"
          element={
            <div className="flex h-screen w-full flex-col items-center justify-center gap-4 bg-gray-light dark:bg-bg-color-dark font-fruitela">
              <h1 className="text-4xl font-bold text-primary dark:text-white">404</h1>
              <p className="text-sm font-semibold text-body-color dark:text-body-color-dark">Página no encontrada</p>
              <BotonRegresar a="/" destino="la página de inicio" />
            </div>
          }
        />
      </Routes>
    </Suspense>
  );
};

export default AppRoutes;

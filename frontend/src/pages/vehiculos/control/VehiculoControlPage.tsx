import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { VscArrowRight, VscBell, VscFilePdf, VscNewFile, VscDebugReverseContinue } from 'react-icons/vsc';
import { LiaTruckPickupSolid } from 'react-icons/lia';
import { EncabezadoPagina } from '../../../components/ui/EncabezadoPagina';
import { SkeletonTimeline } from '../../../components/ui/Skeleton';
import {
  ActividadesVehiculares,
  AvisoAlertas,
  MenuNuevoEvento,
  ModalReporteVehiculo,
  SITUACION_VEHICULO,
  TIPOS_ACTIVIDAD,
} from '../../../components/vehiculos';
import type { ActividadResumen, TipoActividad, VehiculoControl } from '../../../components/vehiculos';
import { InsigniaEstadoSolicitud, esperaOperador } from '../../../components/vehiculos/solicitudes';
import type { SolicitudMantenimiento } from '../../../components/vehiculos/solicitudes';
import { vehiculoService } from '../../../services/vehiculos/vehiculos.service';
import { solicitudService } from '../../../services/vehiculos/solicitudes.service';
import { useToast } from '../../../contexts/ToastContext';
import { useAuth } from '../../../contexts/AuthContext';
import { Boton } from '../../../components/ui/Boton';
import { Chip } from '../../../components/ui/Controles';

const Dato: React.FC<{ etiqueta: string; valor?: React.ReactNode }> = ({ etiqueta, valor }) => (
  <div>
    <p className="text-[10px] font-bold uppercase text-gray-400">{etiqueta}</p>
    <p className="mt-0.5 text-sm font-bold text-black dark:text-white">{valor || '—'}</p>
  </div>
);

export const VehiculoControlPage: React.FC = () => {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { tienePermiso } = useAuth();
  const [vehiculo, setVehiculo] = useState<VehiculoControl | null>(null);
  const [actividades, setActividades] = useState<ActividadResumen[]>([]);
  const [solicitudes, setSolicitudes] = useState<SolicitudMantenimiento[]>([]);
  const [filtroTipo, setFiltroTipo] = useState<TipoActividad | ''>('');
  const [cargandoActividades, setCargandoActividades] = useState(true);
  const [modalReporte, setModalReporte] = useState(false);

  useEffect(() => {
    document.title = 'Vehículo | Control Vehicular';
    vehiculoService
      .obtenerVehiculo(id)
      .then(setVehiculo)
      .catch(() => {
        toast.error('Error', 'No se encontró el vehículo');
        navigate('/admin/panel/vehiculos/control', { replace: true });
      });
    const cargar = () =>
      solicitudService
        .listar()
        .then((r) => setSolicitudes(r.filter((s) => String(s.activo_id) === id)))
        .catch(() => undefined);
    cargar();
    const t = setInterval(cargar, 60000);
    return () => clearInterval(t);
  }, [id]);

  useEffect(() => {
    let vivo = true;
    setCargandoActividades(true);
    vehiculoService
      .listarActividades({ activo_id: id, tipo: filtroTipo || undefined })
      .then((r) => vivo && setActividades(r))
      .catch((e) => vivo && toast.error('Error', e.message || 'No se pudo cargar la actividad'))
      .finally(() => vivo && setCargandoActividades(false));
    return () => {
      vivo = false;
    };
  }, [id, filtroTipo]);

  const porAtender = useMemo(() => solicitudes.filter((s) => esperaOperador(s)), [solicitudes]);

  const sit = vehiculo ? SITUACION_VEHICULO[vehiculo.situacion] : null;

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 font-fruitela">
      <EncabezadoPagina
        icono={LiaTruckPickupSolid}
        titulo={vehiculo ? [vehiculo.placa, vehiculo.comercial_actual].filter(Boolean).join(' - ') : 'Vehículo'}
        regresarA="/admin/panel/vehiculos/control"
        acciones={
          <div className="flex flex-wrap gap-2">
            <Link
              to={`/admin/panel/vehiculos/control/solicitudes${vehiculo ? `?q=${encodeURIComponent(vehiculo.placa)}` : ''}`}
              className="btn btn-md btn-primary"
            >
              <VscBell className="h-4 w-4" />
              Solicitudes
              {porAtender.length > 0 && (
                <span className="rounded-full bg-red-500 px-1.5 text-[10px] font-bold text-white">
                  {porAtender.length}
                </span>
              )}
            </Link>
            {!!vehiculo?.entrega_actual_id && tienePermiso('vehiculos_anular') && (
              <Link
                to={`/admin/panel/vehiculos/control/baja?vehiculo=${vehiculo.id}`}
                className="btn btn-md btn-secondary"
              >
                <VscDebugReverseContinue className="h-4 w-4" />
                Dar de baja
              </Link>
            )}
            {!vehiculo?.entrega_actual_id && vehiculo?.disponible_acta && tienePermiso('vehiculos_registrar') && (
              <Link
                to={`/admin/panel/vehiculos/control/entrega?vehiculo=${vehiculo.id}`}
                className="btn btn-md btn-secondary"
              >
                <VscNewFile className="h-4 w-4" />
                Acta de entrega
              </Link>
            )}
            <Boton type="button" onClick={() => setModalReporte(true)} disabled={!vehiculo} variante="danger">
              <VscFilePdf className="h-4 w-4" />
              Reporte camioneta
            </Boton>
            <MenuNuevoEvento vehiculoId={id} />
          </div>
        }
      />

      {vehiculo && sit && (
        <section className="tarjeta grid grid-cols-2 gap-4 p-5 sm:grid-cols-4">
          <Dato
            etiqueta="Situación"
            valor={<span className={`rounded-full px-2.5 py-0.5 text-[11px] ${sit.clase}`}>{sit.label}</span>}
          />
          <Dato etiqueta="Kilometraje" valor={`${vehiculo.kilometraje_actual.toLocaleString('es-BO')} km`} />
          <Dato
            etiqueta="Responsable"
            valor={
              vehiculo.comercial_actual
                ? `${vehiculo.comercial_actual}${vehiculo.asignado_cargo ? ` · ${vehiculo.asignado_cargo}` : ''}`
                : 'Sin asignar'
            }
          />
          <Dato etiqueta="Color y año" valor={[vehiculo.color, vehiculo.anho].filter(Boolean).join(' · ')} />
        </section>
      )}

      <AvisoAlertas alertas={vehiculo?.alertas} />

      {porAtender.length > 0 && (
        <div className="space-y-2">
          {porAtender.map((s) => (
            <Link
              key={s.id}
              to={`/admin/panel/vehiculos/control/solicitud/${s.id}`}
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 transition-colors hover:bg-red-100/70 dark:border-red-900/50 dark:bg-red-950/30 dark:hover:bg-red-950/50"
            >
              <span className="flex items-center gap-3">
                <VscBell className="h-5 w-5 shrink-0 text-red-600 dark:text-red-400" />
                <span>
                  <span className="block text-sm font-bold text-red-800 dark:text-red-300">
                    Solicitud de mantenimiento de {s.comercial}
                  </span>
                  <span className="block text-[11px] text-red-700/80 dark:text-red-400/80">
                    {[s.es_rutinario && 'Rutinario', s.es_reparacion && 'Reparación', s.es_menor && 'Servicio menor']
                      .filter(Boolean)
                      .join(' y ')}
                  </span>
                </span>
              </span>
              <span className="flex items-center gap-2">
                <InsigniaEstadoSolicitud estado={s.estado} />
                <VscArrowRight className="h-4 w-4 text-red-700 dark:text-red-400" />
              </span>
            </Link>
          ))}
        </div>
      )}

      <section className="tarjeta p-5 sm:p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-titulo text-lg font-bold text-black dark:text-white">Actividad vehicular</h2>
          <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Filtrar por tipo">
            {[{ value: '' as const, label: 'Todas' }, ...TIPOS_ACTIVIDAD].map((t) => (
              <Chip
                rol="tab"
                activo={filtroTipo === t.value}
                key={t.value || 'todas'}
                onClick={() => setFiltroTipo(t.value)}
              >
                {t.label}
              </Chip>
            ))}
            <span className="ml-1 text-xs font-semibold text-body-color dark:text-body-color-dark">
              {actividades.length} {actividades.length === 1 ? 'actividad' : 'actividades'}
            </span>
          </div>
        </div>
        {cargandoActividades ? <SkeletonTimeline items={4} /> : <ActividadesVehiculares actividades={actividades} />}
      </section>
      <ModalReporteVehiculo isOpen={modalReporte} vehiculoId={id} onClose={() => setModalReporte(false)} />
    </div>
  );
};

export default VehiculoControlPage;

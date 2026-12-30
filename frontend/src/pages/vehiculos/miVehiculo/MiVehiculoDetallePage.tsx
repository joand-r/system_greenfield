import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { VscArrowRight, VscTools } from 'react-icons/vsc';
import { BotonRegresar } from '@/components/ui/BotonRegresar';
import { SkeletonFormulario } from '../../../components/ui/Skeleton/index';
import ConfirmModal from '../../../components/ui/ConfirmModal/index';
import { SITUACION_VEHICULO } from '../../../components/vehiculos/index';
import {
  DatosSolicitud,
  EN_TRAMITE,
  InsigniaEstadoSolicitud,
  ayudaDe,
} from '../../../components/vehiculos/solicitudes/index';
import type { MiVehiculoDatos, SolicitudMantenimiento } from '../../../components/vehiculos/solicitudes/index';
import { solicitudService } from '../../../services/vehiculos/solicitudes.service';
import { useLoading } from '../../../contexts/LoadingContext';
import { useToast } from '../../../contexts/ToastContext';
import { formatFecha } from '../../../utils/fecha';
import { Boton } from '../../../components/ui/Boton';
import { BotonTarjeta } from '../../../components/ui/Controles';
import { comoErrorApp } from '../../../utils/errores';
import { PendientesDeEnvio } from '../../../components/offline/PendientesDeEnvio';
import { useColaSolicitudes } from '../../../offline/cola';
import { enLinea } from '../../../offline/conexion';

export const MiVehiculoDetallePage: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { showLoading, hideLoading } = useLoading();
  const [datos, setDatos] = useState<MiVehiculoDatos | null>(null);
  const [error, setError] = useState('');
  const [abierta, setAbierta] = useState<string | null>(null);
  const [cancelando, setCancelando] = useState<SolicitudMantenimiento | null>(null);
  const { pendientes } = useColaSolicitudes();

  const cargar = useCallback(
    () =>
      solicitudService
        .miVehiculo()
        .then(setDatos)
        .catch((e) => setError(e.message || 'No se pudo cargar')),
    [],
  );
  const cantidad = useRef(pendientes.length);
  useEffect(() => {
    if (cantidad.current === pendientes.length) return;
    cantidad.current = pendientes.length;
    cargar();
  }, [pendientes.length, cargar]);

  useEffect(() => {
    document.title = 'Mi Vehículo';
    cargar().then(() => {
      if (!enLinea() || !id) return;
      solicitudService.preparar(id).catch(() => undefined);
      solicitudService.opciones().catch(() => undefined);
    });
  }, [cargar, id]);

  const cancelar = async () => {
    if (!cancelando) return;
    const s = cancelando;
    setCancelando(null);
    showLoading('Cancelando solicitud');
    try {
      await solicitudService.cancelar(s.id);
      toast.success('Solicitud cancelada');
      await cargar();
    } catch (causa) {
      const e = comoErrorApp(causa);
      toast.error('No se pudo cancelar', e.message);
    } finally {
      hideLoading();
    }
  };

  const v = datos?.vehiculos.find((x) => String(x.id) === id);
  const activa = datos?.solicitudes.find((s) => String(s.activo_id) === id && EN_TRAMITE.includes(s.estado)) ?? null;
  const guardada = pendientes.some((p) => String(p.activoId) === id && p.estado !== 'ERROR');
  const historial = (datos?.solicitudes || []).filter((s) => String(s.activo_id) === id);

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6 font-fruitela">
      <BotonRegresar a="/admin/panel/mi-vehiculo" destino="Mi Vehículo" />

      {error ? (
        <p className="tarjeta p-8 text-center text-sm font-semibold text-body-color dark:text-body-color-dark">
          {error}
        </p>
      ) : !datos ? (
        <SkeletonFormulario campos={4} />
      ) : !v ? (
        <p className="tarjeta p-8 text-center text-sm font-semibold text-body-color dark:text-body-color-dark">
          Ese vehículo no está asignado ni prestado a ti.
        </p>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <span className="rounded-md bg-black px-2.5 py-1 font-mono text-sm font-bold tracking-wider text-white dark:bg-white dark:text-black">
              {v.placa}
            </span>
            <div>
              <h1 className="font-titulo text-2xl font-bold text-black dark:text-white">{v.nombre}</h1>
              <p className="text-xs text-body-color dark:text-body-color-dark">
                {[v.color, v.anho, `${v.kilometraje_actual.toLocaleString('es-BO')} km`].filter(Boolean).join(' · ')} ·{' '}
                <span className={`rounded-full px-2 py-0.5 font-bold ${SITUACION_VEHICULO[v.situacion].clase}`}>
                  {SITUACION_VEHICULO[v.situacion].label}
                </span>
              </p>
            </div>
          </div>

          <section className="space-y-3">
            <h2 className="font-titulo text-lg font-bold text-black dark:text-white">¿Qué necesitas?</h2>
            <BotonTarjeta
              variante="tarjeta"
              className="flex items-center gap-4 p-5"
              type="button"
              disabled={!!activa || guardada}
              onClick={() => navigate(`/admin/panel/mi-vehiculo/${v.id}/solicitud`)}
            >
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary dark:bg-white/10 dark:text-white">
                <VscTools className="h-6 w-6" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-bold text-black dark:text-white">Solicitud de mantenimiento</span>
                <span className="block text-xs text-body-color dark:text-body-color-dark">
                  {activa
                    ? 'Este vehículo ya tiene una solicitud en trámite; espera a que se complete.'
                    : guardada
                      ? 'Ya guardaste una solicitud; se enviará sola cuando haya señal.'
                      : 'Pide un mantenimiento o reparación para tu vehículo.'}
                </span>
              </span>
              {!activa && !guardada && <VscArrowRight className="h-5 w-5 shrink-0 text-body-color" />}
            </BotonTarjeta>
          </section>

          <PendientesDeEnvio activoId={v.id} />

          {activa && (
            <section className="tarjeta space-y-4 p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-titulo text-lg font-bold text-black dark:text-white">Tu solicitud en trámite</h2>
                  <p className="text-xs text-body-color dark:text-body-color-dark">{ayudaDe(activa)}</p>
                </div>
                {(activa.estado === 'PENDIENTE' || (activa.es_menor && activa.estado === 'RESERVADA')) && (
                  <Boton type="button" onClick={() => setCancelando(activa)} variante="secondary">
                    Cancelar solicitud
                  </Boton>
                )}
              </div>
              <DatosSolicitud s={activa} />
            </section>
          )}

          <section className="tarjeta p-5 sm:p-6">
            <h2 className="mb-3 font-titulo text-lg font-bold text-black dark:text-white">Mis solicitudes</h2>
            {historial.length === 0 ? (
              <p className="text-xs text-body-color dark:text-body-color-dark">Aún no hiciste solicitudes.</p>
            ) : (
              <ul className="divide-y divide-stroke dark:divide-stroke-dark">
                {historial.map((s) => (
                  <li key={s.id} className="py-3">
                    <BotonTarjeta
                      variante="plano"
                      className="flex w-full flex-wrap items-center justify-between gap-2"
                      type="button"
                      onClick={() => setAbierta(abierta === String(s.id) ? null : String(s.id))}
                    >
                      <span className="text-xs font-semibold text-black dark:text-white">
                        {formatFecha(s.created_at)} · {s.taller || 'Taller'}
                      </span>
                      <InsigniaEstadoSolicitud estado={s.estado} />
                    </BotonTarjeta>
                    {abierta === String(s.id) && (
                      <div className="mt-4">
                        <DatosSolicitud s={s} />
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <ConfirmModal
            isOpen={!!cancelando}
            onCancel={() => setCancelando(null)}
            onConfirm={cancelar}
            title="Cancelar solicitud"
            message="¿Cancelar tu solicitud de mantenimiento? Podrás hacer una nueva."
            confirmText="Cancelar solicitud"
            confirmVariant="danger"
          />
        </>
      )}
    </div>
  );
};

export default MiVehiculoDetallePage;

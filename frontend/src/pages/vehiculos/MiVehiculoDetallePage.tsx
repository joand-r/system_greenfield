import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { VscArrowRight, VscTools } from 'react-icons/vsc';
import { BotonRegresar } from '@/components/ui/BotonRegresar';
import { SkeletonFormulario } from '../../components/ui/Skeleton';
import ConfirmModal from '../../components/ui/ConfirmModal';
import { SITUACION_VEHICULO } from '../../components/vehiculos';
import { DatosSolicitud, EN_TRAMITE, ESTADO_SOLICITUD, InsigniaEstadoSolicitud } from '../../components/vehiculos/solicitudes';
import type { MiVehiculoDatos, SolicitudMantenimiento } from '../../components/vehiculos/solicitudes';
import { solicitudService } from '../../services/vehiculos/solicitudes.service';
import { useLoading } from '../../contexts/LoadingContext';
import { useToast } from '../../contexts/ToastContext';
import { formatFecha } from '../../utils/fecha';

/** Dentro de Mi Vehículo: las opciones disponibles (hoy, solicitar mantenimiento) y el estado de tus solicitudes */
export const MiVehiculoDetallePage: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { showLoading, hideLoading } = useLoading();
  const [datos, setDatos] = useState<MiVehiculoDatos | null>(null);
  const [error, setError] = useState('');
  const [abierta, setAbierta] = useState<string | null>(null);
  const [cancelando, setCancelando] = useState<SolicitudMantenimiento | null>(null);

  const cargar = useCallback(() => solicitudService.miVehiculo().then(setDatos).catch((e) => setError(e.message || 'No se pudo cargar')), []);
  useEffect(() => {
    document.title = 'Mi Vehículo';
    cargar();
  }, [cargar]);

  const cancelar = async () => {
    if (!cancelando) return;
    const s = cancelando;
    setCancelando(null);
    showLoading('Cancelando solicitud');
    try {
      await solicitudService.cancelar(s.id);
      toast.success('Solicitud cancelada');
      await cargar();
    } catch (e: any) {
      toast.error('No se pudo cancelar', e.message);
    } finally {
      hideLoading();
    }
  };

  const v = datos?.vehiculos.find((x) => String(x.id) === id);
  // Cada vehículo tiene su propia solicitud en trámite: una persona puede tener varios
  const activa = datos?.solicitudes.find((s) => String(s.activo_id) === id && EN_TRAMITE.includes(s.estado)) ?? null;
  const historial = (datos?.solicitudes || []).filter((s) => String(s.activo_id) === id);

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6 font-fruitela">
      <BotonRegresar a="/admin/panel/mi-vehiculo" destino="Mi Vehículo" />

      {error ? (
        <p className="tarjeta p-8 text-center text-sm font-semibold text-body-color dark:text-body-color-dark">{error}</p>
      ) : !datos ? (
        <SkeletonFormulario campos={4} />
      ) : !v ? (
        <p className="tarjeta p-8 text-center text-sm font-semibold text-body-color dark:text-body-color-dark">Ese vehículo no está asignado a ti.</p>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <span className="rounded-md bg-black px-2.5 py-1 font-mono text-sm font-bold tracking-wider text-white dark:bg-white dark:text-black">{v.placa}</span>
            <div>
              <h1 className="font-titulo text-2xl font-bold text-black dark:text-white">{v.nombre}</h1>
              <p className="text-xs text-body-color dark:text-body-color-dark">
                {[v.color, v.anho, `${v.kilometraje_actual.toLocaleString('es-BO')} km`].filter(Boolean).join(' · ')} · <span className={`rounded-full px-2 py-0.5 font-bold ${SITUACION_VEHICULO[v.situacion].clase}`}>{SITUACION_VEHICULO[v.situacion].label}</span>
              </p>
            </div>
          </div>

          <section className="space-y-3">
            <h2 className="font-titulo text-lg font-bold text-black dark:text-white">¿Qué necesitas?</h2>
            <button
              type="button"
              disabled={!!activa}
              onClick={() => navigate(`/admin/panel/mi-vehiculo/${v.id}/solicitud`)}
              className="flex w-full items-center gap-4 rounded-2xl border border-stroke bg-white p-5 text-left transition-all hover:border-primary/40 hover:shadow-two focus:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-60 dark:border-stroke-dark dark:bg-dark"
            >
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary dark:bg-white/10 dark:text-white"><VscTools className="h-6 w-6" /></span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-bold text-black dark:text-white">Solicitud de mantenimiento</span>
                <span className="block text-xs text-body-color dark:text-body-color-dark">
                  {activa ? 'Este vehículo ya tiene una solicitud en trámite; espera a que se complete.' : 'Pide un mantenimiento o reparación para tu vehículo.'}
                </span>
              </span>
              {!activa && <VscArrowRight className="h-5 w-5 shrink-0 text-body-color" />}
            </button>
          </section>

          {activa && (
            <section className="tarjeta space-y-4 p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-titulo text-lg font-bold text-black dark:text-white">Tu solicitud en trámite</h2>
                  <p className="text-xs text-body-color dark:text-body-color-dark">{ESTADO_SOLICITUD[activa.estado].ayuda}</p>
                </div>
                {activa.estado === 'PENDIENTE' && <button type="button" onClick={() => setCancelando(activa)} className="btn btn-md btn-secondary">Cancelar solicitud</button>}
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
                    <button type="button" onClick={() => setAbierta(abierta === String(s.id) ? null : String(s.id))} className="flex w-full flex-wrap items-center justify-between gap-2 text-left">
                      <span className="text-xs font-semibold text-black dark:text-white">{formatFecha(s.created_at)} · {s.taller || 'Taller'}</span>
                      <InsigniaEstadoSolicitud estado={s.estado} />
                    </button>
                    {abierta === String(s.id) && <div className="mt-4"><DatosSolicitud s={s} /></div>}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <ConfirmModal isOpen={!!cancelando} onCancel={() => setCancelando(null)} onConfirm={cancelar} title="Cancelar solicitud" message="¿Cancelar tu solicitud de mantenimiento? Podrás hacer una nueva." confirmText="Cancelar solicitud" confirmVariant="danger" />
        </>
      )}
    </div>
  );
};

export default MiVehiculoDetallePage;

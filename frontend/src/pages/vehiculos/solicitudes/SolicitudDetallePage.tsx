import React, { useCallback, useEffect, useState } from 'react';
import { useLocation, useParams } from 'react-router-dom';
import { VscFilePdf } from 'react-icons/vsc';
import { BotonRegresar } from '@/components/ui/BotonRegresar';
import { VisorArchivo } from '../../../components/ui/VisorArchivo';
import { SkeletonFormulario } from '../../../components/ui/Skeleton';
import {
  AccionesSolicitud,
  DatosSolicitud,
  InsigniaEstadoSolicitud,
  LineaTiempoMantenimiento,
  VistaPreviaSolicitud,
} from '../../../components/vehiculos/solicitudes';
import type { ReservarSolicitud, SolicitudMantenimiento } from '../../../components/vehiculos/solicitudes';
import { ModalCerrarActividad, PanelValidacion } from '../../../components/vehiculos/detalle';
import { AvisoAlertas } from '../../../components/vehiculos';
import type { ActividadDetalle, CerrarActividad, ValidarMantenimiento } from '../../../components/vehiculos';
import { solicitudService } from '../../../services/vehiculos/solicitudes.service';
import { vehiculoService } from '../../../services/vehiculos/vehiculos.service';
import { esPdfUrl } from '../../../utils/archivo';
import { useLoading } from '../../../contexts/LoadingContext';
import { useToast } from '../../../contexts/ToastContext';
import { useAuth } from '../../../contexts/AuthContext';
import { comoErrorApp } from '../../../utils/errores';

export const SolicitudDetallePage: React.FC = () => {
  const { id } = useParams();
  const toast = useToast();
  const { tienePermiso } = useAuth();
  const puedeRegistrar = tienePermiso('vehiculos_registrar');
  const puedeValidar = tienePermiso('vehiculos_validar');
  const { showLoading, hideLoading } = useLoading();
  const [s, setS] = useState<SolicitudMantenimiento | null>(null);
  const [error, setError] = useState('');
  const [mant, setMant] = useState<ActividadDetalle | null>(null);
  const [devolviendo, setDevolviendo] = useState(false);
  const [verFirmada, setVerFirmada] = useState(false);
  const { state } = useLocation();
  const [vistaPrevia, setVistaPrevia] = useState(!!(state as { vistaPrevia?: boolean } | null)?.vistaPrevia);

  const cargar = useCallback(
    () =>
      solicitudService
        .obtener(id!)
        .then(setS)
        .catch((e) => setError(e.message || 'No se encontró la solicitud')),
    [id],
  );

  useEffect(() => {
    if (!s?.actividad_id) return setMant(null);
    vehiculoService
      .obtenerActividad(s.actividad_id)
      .then(setMant)
      .catch(() => setMant(null));
  }, [s?.actividad_id]);
  useEffect(() => {
    document.title = 'Solicitud de mantenimiento | Control Vehicular';
    cargar();
  }, [cargar]);

  const ejecutar = async (
    mensaje: string,
    fn: () => Promise<SolicitudMantenimiento>,
    ok: string,
    alTerminar?: (r: SolicitudMantenimiento) => void,
  ) => {
    showLoading(mensaje);
    try {
      const r = await fn();
      setS(r);
      toast.success(ok);
      alTerminar?.(r);
    } catch (causa) {
      const e = comoErrorApp(causa);
      toast.error('No se pudo completar', e.message || 'Intenta de nuevo');
    } finally {
      hideLoading();
    }
  };

  const ejecutarMant = async (mensaje: string, fn: () => Promise<ActividadDetalle>, ok: string) => {
    showLoading(mensaje);
    try {
      setMant(await fn());
      toast.success(ok);
    } catch (causa) {
      const e = comoErrorApp(causa);
      toast.error('No se pudo completar', e.message || 'Intenta de nuevo');
    } finally {
      hideLoading();
    }
  };
  const devolver = (d: CerrarActividad) => {
    setDevolviendo(false);
    ejecutarMant('Guardando', () => vehiculoService.cerrar(mant!.id, d), 'Devolución registrada');
  };
  const validar = (d: ValidarMantenimiento) =>
    ejecutarMant(
      'Guardando validación',
      () => vehiculoService.validarMantenimiento(mant!.id, d),
      d.resultado === 'VALIDADO' ? 'Mantenimiento validado' : 'Mantenimiento observado',
    );
  const mantAbierto = !!mant && mant.estado === 'EN_CURSO' && !mant.fecha_fin;

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6 font-fruitela">
      <BotonRegresar a="/admin/panel/vehiculos/control/solicitudes" destino="Solicitudes" />

      {error ? (
        <p className="tarjeta p-8 text-center text-sm font-semibold text-body-color dark:text-body-color-dark">
          {error}
        </p>
      ) : !s ? (
        <SkeletonFormulario campos={6} />
      ) : (
        <>
          <section className="tarjeta flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6">
            <div className="flex min-w-0 items-center gap-4">
              <span className="rounded-lg bg-black px-3.5 py-2 font-mono text-xl font-bold tracking-widest text-white dark:bg-white dark:text-black">
                {s.placa}
              </span>
              <div className="min-w-0">
                <h1 className="font-titulo text-xl font-bold text-black dark:text-white sm:text-2xl">
                  Solicitud de mantenimiento
                </h1>
                <p className="text-xs text-body-color dark:text-body-color-dark">
                  {s.vehiculo} · {s.codigo} · {s.comercial}
                  {s.origen === 'ENCARGADO' && s.creada_por_nombre ? ` · Registrada por ${s.creada_por_nombre}` : ''}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {s.es_rutinario && (
                <span className="rounded-md bg-sky-500/10 px-2 py-1 text-[11px] font-bold text-sky-700 dark:text-sky-400">
                  Rutinario
                </span>
              )}
              {s.es_reparacion && (
                <span className="rounded-md bg-orange-500/10 px-2 py-1 text-[11px] font-bold text-orange-700 dark:text-orange-400">
                  Reparación
                </span>
              )}
              {s.es_menor && (
                <span className="rounded-md bg-emerald-500/10 px-2 py-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                  Servicio menor
                </span>
              )}
              <InsigniaEstadoSolicitud estado={s.estado} />
            </div>
          </section>

          <LineaTiempoMantenimiento s={s} mant={mant} />

          <AccionesSolicitud
            s={s}
            puedeValidar={puedeValidar}
            onVistaPrevia={() => setVistaPrevia(true)}
            onAgendar={(d) =>
              ejecutar('Agendando', () => solicitudService.agendar(s.id, d), 'Firma validada y fecha agendada')
            }
            onDevolver={mantAbierto && puedeRegistrar ? () => setDevolviendo(true) : undefined}
            onReservar={(d: ReservarSolicitud) =>
              ejecutar('Reservando', () => solicitudService.reservar(s.id, d), 'Fecha reservada')
            }
            onRechazar={(m) => ejecutar('Rechazando', () => solicitudService.rechazar(s.id, m), 'Solicitud rechazada')}
            onConvertir={() =>
              ejecutar(
                'Registrando ingreso al taller',
                () => solicitudService.convertir(s.id),
                'Ingreso al taller registrado',
              )
            }
          />

          <AvisoAlertas alertas={s.alertas} />
          <VistaPreviaSolicitud s={s} isOpen={vistaPrevia} onClose={() => setVistaPrevia(false)} />

          {s.firmado_url && (
            <>
              <button
                type="button"
                onClick={() => setVerFirmada(true)}
                className="inline-flex items-center gap-2 rounded-xl border border-stroke px-3.5 py-2 text-xs font-bold text-primary transition-colors hover:bg-primary/5 dark:border-stroke-dark dark:text-white dark:hover:bg-white/5"
              >
                <VscFilePdf className="h-4 w-4" />
                Ver la hoja firmada{esPdfUrl(s.firmado_url) ? ' (PDF)' : ''}
              </button>
              {verFirmada && (
                <VisorArchivo
                  archivos={[{ url: s.firmado_url, titulo: 'Hoja firmada' }]}
                  onClose={() => setVerFirmada(false)}
                />
              )}
            </>
          )}

          <section className="tarjeta p-5 sm:p-6">
            <DatosSolicitud s={s} sinEstado />
          </section>

          {mant && mant.estado !== 'ANULADA' && (
            <>
              <section className="tarjeta p-5 sm:p-6">
                <h2 className="mb-1 font-titulo text-base font-bold text-black dark:text-white">
                  Mantenimiento · {mant.codigo}
                </h2>
                <p className="text-xs text-body-color dark:text-body-color-dark">
                  {mant.fecha_fin
                    ? `Devuelto el ${mant.fecha_fin}${mant.hora_fin ? ` a las ${mant.hora_fin}` : ''}.`
                    : 'El vehículo está en el taller. Registra la devolución cuando regrese.'}
                </p>
              </section>
              <PanelValidacion
                key={`${mant.validacion}-${mant.fecha_fin}`}
                actividad={mant}
                puedeValidar={!!mant.fecha_fin}
                sinPermiso={!puedeValidar}
                onValidar={validar}
              />
              <ModalCerrarActividad
                key={String(devolviendo)}
                actividad={mant}
                isOpen={devolviendo}
                onClose={() => setDevolviendo(false)}
                onConfirm={devolver}
              />
            </>
          )}
        </>
      )}
    </div>
  );
};

export default SolicitudDetallePage;

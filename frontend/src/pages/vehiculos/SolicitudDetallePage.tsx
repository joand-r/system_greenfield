import React, { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { BotonRegresar } from '@/components/ui/BotonRegresar';
import { SkeletonFormulario } from '../../components/ui/Skeleton';
import { AccionesSolicitud, DatosSolicitud, generarSolicitudPdf } from '../../components/vehiculos/solicitudes';
import type { ReservarSolicitud, SolicitudMantenimiento } from '../../components/vehiculos/solicitudes';
import { ModalCerrarActividad, PanelValidacion } from '../../components/vehiculos/detalle';
import { AvisoAlertas } from '../../components/vehiculos';
import type { ActividadDetalle, CerrarActividad, ValidarMantenimiento } from '../../components/vehiculos';
import { solicitudService } from '../../services/vehiculos/solicitudes.service';
import { vehiculoService } from '../../services/vehiculos/vehiculos.service';
import { useLoading } from '../../contexts/LoadingContext';
import { useToast } from '../../contexts/ToastContext';

/** Detalle de una solicitud para el operador: todo el trámite en un solo lugar (agendar, ingreso al taller, devolución y validación) */
export const SolicitudDetallePage: React.FC = () => {
  const { id } = useParams();
  const toast = useToast();
  const { showLoading, hideLoading } = useLoading();
  const [s, setS] = useState<SolicitudMantenimiento | null>(null);
  const [error, setError] = useState('');
  const [mant, setMant] = useState<ActividadDetalle | null>(null);
  const [devolviendo, setDevolviendo] = useState(false);

  const cargar = useCallback(() => solicitudService.obtener(id!).then(setS).catch((e) => setError(e.message || 'No se encontró la solicitud')), [id]);

  // El mantenimiento que nació de esta solicitud: se sigue desde aquí
  useEffect(() => {
    if (!s?.actividad_id) return setMant(null);
    vehiculoService.obtenerActividad(s.actividad_id).then(setMant).catch(() => setMant(null));
  }, [s?.actividad_id]);
  useEffect(() => {
    document.title = 'Solicitud de mantenimiento | Control Vehicular';
    cargar();
  }, [cargar]);

  const ejecutar = async (mensaje: string, fn: () => Promise<SolicitudMantenimiento>, ok: string, alTerminar?: (r: SolicitudMantenimiento) => void) => {
    showLoading(mensaje);
    try {
      const r = await fn();
      setS(r);
      toast.success(ok);
      alTerminar?.(r);
    } catch (e: any) {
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
    } catch (e: any) {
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
    ejecutarMant('Guardando validación', () => vehiculoService.validarMantenimiento(mant!.id, d), d.resultado === 'VALIDADO' ? 'Mantenimiento validado' : 'Mantenimiento observado');
  const mantAbierto = !!mant && mant.estado === 'EN_CURSO' && !mant.fecha_fin;

  const descargar = async () => {
    if (!s) return;
    try {
      await generarSolicitudPdf(s);
    } catch {
      toast.error('No se pudo generar el PDF');
    }
  };

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6 font-fruitela">
      <BotonRegresar a="/admin/panel/vehiculos/control/solicitudes" destino="Solicitudes" />

      {error ? (
        <p className="tarjeta p-8 text-center text-sm font-semibold text-body-color dark:text-body-color-dark">{error}</p>
      ) : !s ? (
        <SkeletonFormulario campos={6} />
      ) : (
        <>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h1 className="font-titulo text-2xl font-bold text-black dark:text-white">Solicitud · {s.placa}</h1>
              <p className="text-xs text-body-color dark:text-body-color-dark">{s.comercial} · {[s.es_rutinario && 'Rutinario', s.es_reparacion && 'Reparación'].filter(Boolean).join(' y ')}</p>
            </div>
          </div>

          <AccionesSolicitud
            s={s}
            onDescargar={descargar}
            onAgendar={(d) => ejecutar('Agendando', () => solicitudService.agendar(s.id, d), 'Firma validada y fecha agendada')}
            onDevolver={mantAbierto ? () => setDevolviendo(true) : undefined}
            onReservar={(d: ReservarSolicitud) => ejecutar('Reservando', () => solicitudService.reservar(s.id, d), 'Fecha reservada')}
            onRechazar={(m) => ejecutar('Rechazando', () => solicitudService.rechazar(s.id, m), 'Solicitud rechazada')}
            onConvertir={() => ejecutar('Registrando ingreso al taller', () => solicitudService.convertir(s.id), 'Ingreso al taller registrado')}
          />

          <AvisoAlertas alertas={s.alertas} />

          {s.firmado_url && (
            <a href={s.firmado_url} target="_blank" rel="noreferrer" className="inline-block text-xs font-bold text-primary hover:underline dark:text-white">Ver la hoja firmada</a>
          )}

          <section className="tarjeta p-5 sm:p-6"><DatosSolicitud s={s} /></section>

          {mant && mant.estado !== 'ANULADA' && (
            <>
              <section className="tarjeta p-5 sm:p-6">
                <h2 className="mb-1 font-titulo text-base font-bold text-black dark:text-white">Mantenimiento · {mant.codigo}</h2>
                <p className="text-xs text-body-color dark:text-body-color-dark">
                  {mant.fecha_fin ? `Devuelto el ${mant.fecha_fin}${mant.hora_fin ? ` a las ${mant.hora_fin}` : ''}.` : 'El vehículo está en el taller. Registra la devolución cuando regrese.'}
                </p>
              </section>
              <PanelValidacion key={`${mant.validacion}-${mant.fecha_fin}`} actividad={mant} puedeValidar={!!mant.fecha_fin} onValidar={validar} />
              <ModalCerrarActividad key={String(devolviendo)} actividad={mant} isOpen={devolviendo} onClose={() => setDevolviendo(false)} onConfirm={devolver} />
            </>
          )}
        </>
      )}
    </div>
  );
};

export default SolicitudDetallePage;

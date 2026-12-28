import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { VscCheck, VscCircleSlash, VscCloudDownload, VscLaw } from 'react-icons/vsc';
import { descargarActaEntregaPdf } from '../../../components/vehiculos/acta';
import { BotonRegresar } from '@/components/ui/BotonRegresar';
import { SkeletonFormulario } from '../../../components/ui/Skeleton';
import ConfirmModal from '../../../components/ui/ConfirmModal';
import {
  DatosActividad,
  ModalCerrarActividad,
  PanelActaFirmada,
  PanelValidacion,
} from '../../../components/vehiculos/detalle';
import { ESTADO_ACTIVIDAD, getTipoActividad } from '../../../components/vehiculos';
import type { ActividadDetalle, CerrarActividad, ValidarMantenimiento } from '../../../components/vehiculos';
import { vehiculoService } from '../../../services/vehiculos/vehiculos.service';
import { useLoading } from '../../../contexts/LoadingContext';
import { useToast } from '../../../contexts/ToastContext';
import { useAuth } from '../../../contexts/AuthContext';
import { Boton } from '../../../components/ui/Boton';
import { comoErrorApp } from '../../../utils/errores';

export const ActividadVehicularDetallePage: React.FC = () => {
  const { id } = useParams();
  const toast = useToast();
  const { tienePermiso } = useAuth();
  const puedeRegistrar = tienePermiso('vehiculos_registrar');
  const puedeValidar = tienePermiso('vehiculos_validar');
  const puedeAnular = tienePermiso('vehiculos_anular');
  const { showLoading, hideLoading } = useLoading();
  const [a, setA] = useState<ActividadDetalle | null>(null);
  const [error, setError] = useState('');
  const [cerrando, setCerrando] = useState(false);
  const [anulando, setAnulando] = useState(false);

  const cargar = useCallback(async () => {
    try {
      setA(await vehiculoService.obtenerActividad(id!));
    } catch (causa) {
      const e = comoErrorApp(causa);
      setError(e.message || 'No se encontró la actividad');
    }
  }, [id]);

  useEffect(() => {
    document.title = 'Actividad vehicular | Control Vehicular';
    cargar();
  }, [cargar]);

  const ejecutar = async (mensaje: string, fn: () => Promise<ActividadDetalle>, ok: string) => {
    showLoading(mensaje);
    try {
      setA(await fn());
      toast.success(ok);
    } catch (causa) {
      const e = comoErrorApp(causa);
      toast.error('No se pudo completar', e.message || 'Intenta de nuevo');
    } finally {
      hideLoading();
    }
  };

  const cerrar = (d: CerrarActividad) => {
    setCerrando(false);
    ejecutar('Guardando', () => vehiculoService.cerrar(id!, d), 'Cierre registrado');
  };
  const validar = (d: ValidarMantenimiento) =>
    ejecutar(
      'Guardando validación',
      () => vehiculoService.validarMantenimiento(id!, d),
      d.resultado === 'VALIDADO' ? 'Mantenimiento validado' : 'Mantenimiento observado',
    );
  const guardarActaFirmada = (url: string) =>
    ejecutar('Guardando acta firmada', () => vehiculoService.subirActaFirmada(id!, url), 'Acta firmada guardada');
  const anular = () => {
    setAnulando(false);
    ejecutar('Anulando', () => vehiculoService.anular(id!), 'Actividad anulada');
  };

  const descargarActa = async () => {
    if (!a) return;
    showLoading('Generando acta');
    try {
      await descargarActaEntregaPdf(a);
    } catch (causa) {
      const e = comoErrorApp(causa);
      toast.error('No se pudo generar el PDF', e.message || 'Intenta de nuevo');
    } finally {
      hideLoading();
    }
  };

  const tipo = a ? getTipoActividad(a.tipo) : null;
  const enCurso = a?.estado === 'EN_CURSO';
  const abierta =
    !!a &&
    a.tipo !== 'REVISION' &&
    a.tipo !== 'SINIESTRO' &&
    a.tipo !== 'ENTREGA' &&
    a.tipo !== 'BAJA' &&
    a.tipo !== 'INCIDENCIA' &&
    a.tipo !== 'TRASPASO' &&
    enCurso &&
    !a.fecha_fin;
  const etiquetaCierre = a?.tipo === 'MANTENIMIENTO' ? 'Registrar retorno' : 'Registrar devolución';

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6 font-fruitela">
      <BotonRegresar
        a={a ? `/admin/panel/vehiculos/control/${a.activo_id}` : '/admin/panel/vehiculos/control'}
        destino="Vehículo"
      />

      {error ? (
        <p className="tarjeta p-8 text-center text-sm font-semibold text-body-color dark:text-body-color-dark">
          {error}
        </p>
      ) : !a || !tipo ? (
        <SkeletonFormulario campos={6} />
      ) : (
        <>
          <section className="tarjeta space-y-4 p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex min-w-0 items-center gap-4">
                <span className="rounded-lg bg-black px-3.5 py-2 font-mono text-xl font-bold tracking-widest text-white dark:bg-white dark:text-black">
                  {a.placa}
                </span>
                <div className="min-w-0">
                  <h1 className="font-titulo text-xl font-bold text-black dark:text-white sm:text-2xl">{tipo.label}</h1>
                  <p className="text-xs text-body-color dark:text-body-color-dark">
                    {a.vehiculo} · {a.codigo}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold ${tipo.clase}`}
                >
                  <tipo.icono className="h-3.5 w-3.5" />
                  {tipo.label}
                </span>
                <span className={`rounded-lg px-2.5 py-1 text-xs font-bold ${ESTADO_ACTIVIDAD[a.estado].clase}`}>
                  {ESTADO_ACTIVIDAD[a.estado].label}
                </span>
              </div>
            </div>
            {enCurso && (
              <div className="flex flex-wrap gap-2 border-t border-stroke pt-4 dark:border-white/10">
                {a.tipo === 'ENTREGA' && (
                  <>
                    <Link to="/admin/panel/vehiculos/control/politicas" className="btn btn-md btn-secondary">
                      <VscLaw className="h-4 w-4" />
                      Política POL-06
                    </Link>
                    {a.origen !== 'CARGA_INICIAL' && (
                      <Boton type="button" icono={VscCloudDownload} onClick={descargarActa}>
                        Descargar acta
                      </Boton>
                    )}
                  </>
                )}
                {abierta && puedeRegistrar && (
                  <Boton type="button" icono={VscCheck} onClick={() => setCerrando(true)}>
                    {etiquetaCierre}
                  </Boton>
                )}
                {puedeAnular && (
                  <Boton type="button" icono={VscCircleSlash} onClick={() => setAnulando(true)} variante="secondary">
                    Anular
                  </Boton>
                )}
              </div>
            )}
          </section>

          <section className="tarjeta p-5 sm:p-6">
            <DatosActividad a={a} />
          </section>

          {a.tipo === 'ENTREGA' && a.origen !== 'CARGA_INICIAL' && (
            <PanelActaFirmada
              key={`${a.acta_firmada_url}-${a.estado}`}
              actividad={a}
              onDescargar={descargarActa}
              onGuardar={guardarActaFirmada}
              soloLectura={!puedeRegistrar}
            />
          )}

          {a.tipo === 'MANTENIMIENTO' && a.estado !== 'ANULADA' && (
            <PanelValidacion
              key={`${a.validacion}-${a.fecha_fin}`}
              actividad={a}
              puedeValidar={!!a.fecha_fin}
              sinPermiso={!puedeValidar}
              onValidar={validar}
            />
          )}

          <ModalCerrarActividad
            key={String(cerrando)}
            actividad={a}
            isOpen={cerrando}
            onClose={() => setCerrando(false)}
            onConfirm={cerrar}
          />
          <ConfirmModal
            isOpen={anulando}
            onCancel={() => setAnulando(false)}
            onConfirm={anular}
            title="Anular actividad"
            message={`¿Anular ${a.codigo}? El vehículo quedará libre de esta actividad.`}
            confirmText="Anular"
            confirmVariant="danger"
          />
        </>
      )}
    </div>
  );
};

export default ActividadVehicularDetallePage;

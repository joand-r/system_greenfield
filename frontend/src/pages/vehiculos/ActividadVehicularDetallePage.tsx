import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { VscCheck, VscCircleSlash, VscCloudDownload, VscLaw } from 'react-icons/vsc';
import { descargarActaEntregaPdf } from '../../components/vehiculos/acta';
import { BotonRegresar } from '@/components/ui/BotonRegresar';
import { SkeletonFormulario } from '../../components/ui/Skeleton';
import ConfirmModal from '../../components/ui/ConfirmModal';
import { DatosActividad, ModalCerrarActividad, PanelActaFirmada, PanelValidacion } from '../../components/vehiculos/detalle';
import { getTipoActividad } from '../../components/vehiculos';
import type { ActividadDetalle, CerrarActividad, ValidarMantenimiento } from '../../components/vehiculos';
import { vehiculoService } from '../../services/vehiculos/vehiculos.service';
import { useLoading } from '../../contexts/LoadingContext';
import { useToast } from '../../contexts/ToastContext';
import { useAuth } from '../../contexts/AuthContext';
import { Boton } from '../../components/ui/Boton';

/** Detalle de una actividad: datos, devolución/retorno, validación del mantenimiento y anulación */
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
    } catch (e: any) {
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
    } catch (e: any) {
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
    ejecutar('Guardando validación', () => vehiculoService.validarMantenimiento(id!, d), d.resultado === 'VALIDADO' ? 'Mantenimiento validado' : 'Mantenimiento observado');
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
    } catch (e: any) {
      toast.error('No se pudo generar el PDF', e.message || 'Intenta de nuevo');
    } finally {
      hideLoading();
    }
  };

  const tipo = a ? getTipoActividad(a.tipo) : null;
  const enCurso = a?.estado === 'EN_CURSO';
  const abierta = !!a && a.tipo !== 'REVISION' && a.tipo !== 'SINIESTRO' && a.tipo !== 'ENTREGA' && a.tipo !== 'BAJA' && a.tipo !== 'INCIDENCIA' && a.tipo !== 'TRASPASO' && enCurso && !a.fecha_fin;
  const etiquetaCierre = a?.tipo === 'MANTENIMIENTO' ? 'Registrar retorno' : 'Registrar devolución';

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6 font-fruitela">
      <BotonRegresar a={a ? `/admin/panel/vehiculos/control/${a.activo_id}` : '/admin/panel/vehiculos/control'} destino="Vehículo" />

      {error ? (
        <p className="tarjeta p-8 text-center text-sm font-semibold text-body-color dark:text-body-color-dark">{error}</p>
      ) : !a || !tipo ? (
        <SkeletonFormulario campos={6} />
      ) : (
        <>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h1 className="font-titulo text-2xl font-bold text-black dark:text-white">{tipo.label} · {a.placa}</h1>
              <p className="text-xs text-body-color dark:text-body-color-dark">{a.codigo} · {a.vehiculo}</p>
            </div>
            {enCurso && (
              <div className="flex flex-wrap gap-2">
                {a.tipo === 'ENTREGA' && (
                  <>
                    <Link to="/admin/panel/vehiculos/control/politicas" className="btn btn-md btn-secondary"><VscLaw className="h-4 w-4" />Política POL-06</Link>
                    {a.origen !== 'CARGA_INICIAL' && (
                      <Boton type="button" onClick={descargarActa}><VscCloudDownload className="h-4 w-4" />Descargar acta</Boton>
                    )}
                  </>
                )}
                {abierta && puedeRegistrar && (
                  <Boton type="button" onClick={() => setCerrando(true)}><VscCheck className="h-4 w-4" />{etiquetaCierre}</Boton>
                )}
                {puedeAnular && <Boton type="button" onClick={() => setAnulando(true)} variante="secondary"><VscCircleSlash className="h-4 w-4" />Anular</Boton>}
              </div>
            )}
          </div>

          <section className="tarjeta p-5 sm:p-6"><DatosActividad a={a} /></section>

          {a.tipo === 'ENTREGA' && a.origen !== 'CARGA_INICIAL' && (
            <PanelActaFirmada key={`${a.acta_firmada_url}-${a.estado}`} actividad={a} onDescargar={descargarActa} onGuardar={guardarActaFirmada} soloLectura={!puedeRegistrar} />
          )}

          {a.tipo === 'MANTENIMIENTO' && a.estado !== 'ANULADA' && (
            <PanelValidacion key={`${a.validacion}-${a.fecha_fin}`} actividad={a} puedeValidar={!!a.fecha_fin} sinPermiso={!puedeValidar} onValidar={validar} />
          )}

          <ModalCerrarActividad key={String(cerrando)} actividad={a} isOpen={cerrando} onClose={() => setCerrando(false)} onConfirm={cerrar} />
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

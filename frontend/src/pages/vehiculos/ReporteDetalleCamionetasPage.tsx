import React, { useEffect, useMemo, useState } from 'react';
import { VscCalendar, VscCloudDownload, VscTable } from 'react-icons/vsc';
import { BotonRegresar } from '@/components/ui/BotonRegresar';
import { SkeletonTabla } from '../../components/ui/Skeleton';
import { ESTADOS_FILA, ModalSeguimiento, TablaDetalleCamionetas, claveFila, fechaCorta, generarReporteDetalleCamionetasPdf } from '../../components/vehiculos/reportes';
import type { EstadoFilaDetalle, FilaDetalleCamioneta, GuardarSeguimiento } from '../../components/vehiculos/reportes';
import { reportesService } from '../../services/vehiculos/reportes.service';
import { useToast } from '../../contexts/ToastContext';
import { useAuth } from '../../contexts/AuthContext';
import { hoyISO } from '../../utils/fecha';
import { Boton } from '../../components/ui/Boton';

const ORDEN: EstadoFilaDetalle[] = ['EN_TALLER', 'RESERVADA', 'FIRMADA', 'PENDIENTE'];

/** Reporte "Detalles de camionetas": las que están en trámite o en el taller, con lo que completa el operador. Se descarga en PDF. */
export const ReporteDetalleCamionetasPage: React.FC = () => {
  const toast = useToast();
  const { tienePermiso } = useAuth();
  const [filas, setFilas] = useState<FilaDetalleCamioneta[] | null>(null);
  const [editando, setEditando] = useState<FilaDetalleCamioneta | null>(null);
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    document.title = 'Detalles de camionetas | Control Vehicular';
    reportesService
      .detalleCamionetas()
      .then(setFilas)
      .catch((e) => {
        setFilas([]);
        toast.error('Error', e.message || 'No se pudo cargar el reporte');
      });
  }, []);

  const conteo = useMemo(() => ORDEN.map((k) => ({ k, n: (filas || []).filter((f) => f.estado_clave === k).length })).filter((c) => c.n > 0), [filas]);

  const guardar = async (d: GuardarSeguimiento) => {
    setGuardando(true);
    try {
      const nueva = await reportesService.guardarSeguimiento(d);
      setFilas((prev) => (prev || []).map((f) => (claveFila(f) === claveFila(nueva) ? nueva : f)));
      setEditando(null);
      toast.success('Guardado', 'Los datos de la camioneta se actualizaron');
    } catch (e: any) {
      toast.error('No se pudo guardar', e.message || 'Intenta de nuevo');
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 font-fruitela">
      <BotonRegresar a="/admin/panel/vehiculos/control" destino="Control Vehicular" />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-white">
            <VscTable className="h-6 w-6" />
          </span>
          <div>
            <h1 className="font-titulo text-2xl font-bold text-black dark:text-white">Detalles de camionetas</h1>
            <p className="mt-0.5 inline-flex items-center gap-1.5 text-xs font-semibold text-body-color dark:text-body-color-dark">
              <VscCalendar className="h-3.5 w-3.5" />
              {fechaCorta(hoyISO())}
            </p>
          </div>
        </div>
        <Boton type="button" disabled={!filas?.length} onClick={() => filas && generarReporteDetalleCamionetasPdf(filas)}>
          <VscCloudDownload className="h-4 w-4" />
          Descargar PDF
        </Boton>
      </div>

      {conteo.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {conteo.map(({ k, n }) => (
            <span key={k} className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-bold ${ESTADOS_FILA[k].clase}`}>
              <span className={`h-2 w-2 rounded-full ${ESTADOS_FILA[k].punto}`} />
              {ESTADOS_FILA[k].texto}
              <span className="rounded-full bg-white/70 px-1.5 text-[11px] dark:bg-black/30">{n}</span>
            </span>
          ))}
        </div>
      )}

      {!filas ? (
        <SkeletonTabla filas={5} columnas={9} />
      ) : filas.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-stroke py-16 dark:border-stroke-dark">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary dark:bg-white/10 dark:text-white">
            <VscTable className="h-7 w-7" />
          </span>
          <p className="text-sm font-bold text-black/60 dark:text-white/60">Sin camionetas en mantenimiento</p>
        </div>
      ) : (
        <TablaDetalleCamionetas filas={filas} onEditar={tienePermiso('vehiculos_registrar') ? setEditando : undefined} />
      )}

      <ModalSeguimiento fila={editando} guardando={guardando} onClose={() => setEditando(null)} onGuardar={guardar} />
    </div>
  );
};

export default ReporteDetalleCamionetasPage;

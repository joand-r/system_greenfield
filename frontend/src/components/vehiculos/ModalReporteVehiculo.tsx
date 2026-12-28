import React, { useEffect, useMemo, useState } from 'react';
import { VscAdd, VscFilePdf } from 'react-icons/vsc';
import { ModalBase } from '../ui/ModalBase';
import { useToast } from '../../contexts/ToastContext';
import { vehiculoService } from '../../services/vehiculos/vehiculos.service';
import { FilaActividadReporte } from './FilaActividadReporte';
import { rotuloActividad } from './reporteVehiculoPersonalizadoPdf';
import { descargarReporteVehiculo, descargarReportePersonalizado } from './reporteVehiculo';
import type { ActividadDetalle, ActividadResumen, Id } from './types';

import { Boton } from '../ui/Boton';
import { BotonTarjeta } from '../ui/Controles';
import { comoErrorApp } from '../../utils/errores';

interface Props {
  isOpen: boolean;
  vehiculoId: Id;
  onClose: () => void;
}

interface Fila {
  clave: number;
  actividadId: string;
  fotos: string[];
}

type Modo = 'COMPLETO' | 'PERSONALIZADO';

const Opcion: React.FC<{ activa: boolean; titulo: string; texto: string; onClick: () => void }> = ({
  activa,
  titulo,
  texto,
  onClick,
}) => (
  <BotonTarjeta
    variante="tarjeta"
    rol="toggle"
    activo={activa}
    className="border-2 p-3"
    type="button"
    onClick={onClick}
  >
    <p className="text-sm font-bold text-black dark:text-white">{titulo}</p>
    <p className="mt-0.5 text-[11px] text-gray-500 dark:text-gray-400">{texto}</p>
  </BotonTarjeta>
);

export const ModalReporteVehiculo: React.FC<Props> = ({ isOpen, vehiculoId, onClose }) => {
  const toast = useToast();
  const [modo, setModo] = useState<Modo>('COMPLETO');
  const [actividades, setActividades] = useState<ActividadResumen[]>([]);
  const [detalles, setDetalles] = useState<Record<string, ActividadDetalle>>({});
  const [cargandoDetalle, setCargandoDetalle] = useState<string | null>(null);
  const [filas, setFilas] = useState<Fila[]>([{ clave: 1, actividadId: '', fotos: [] }]);
  const [generando, setGenerando] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setModo('COMPLETO');
    setDetalles({});
    setFilas([{ clave: 1, actividadId: '', fotos: [] }]);
    vehiculoService
      .listarActividades({ activo_id: vehiculoId })
      .then((l) => setActividades(l.filter((a) => a.estado !== 'ANULADA')))
      .catch(() => setActividades([]));
  }, [isOpen, vehiculoId]);

  const opcionesPara = (actual: string) =>
    actividades
      .filter((a) => String(a.id) === actual || !filas.some((f) => f.actividadId === String(a.id)))
      .map((a) => ({ id: String(a.id), label: rotuloActividad(a), sublabel: a.codigo }));

  const elegir = async (clave: number, id: string) => {
    setFilas((fs) => fs.map((f) => (f.clave === clave ? { ...f, actividadId: id, fotos: [] } : f)));
    if (detalles[id]) return;
    setCargandoDetalle(id);
    try {
      const d = await vehiculoService.obtenerActividad(id);
      setDetalles((m) => ({ ...m, [id]: d }));
    } catch (causa) {
      const e = comoErrorApp(causa);
      toast.error('Error', e.message || 'No se pudo cargar la actividad');
    } finally {
      setCargandoDetalle(null);
    }
  };

  const alternarFoto = (clave: number, url: string) =>
    setFilas((fs) =>
      fs.map((f) =>
        f.clave === clave
          ? { ...f, fotos: f.fotos.includes(url) ? f.fotos.filter((x) => x !== url) : [...f.fotos, url] }
          : f,
      ),
    );

  const agregarFila = () =>
    setFilas((fs) => [...fs, { clave: Math.max(0, ...fs.map((f) => f.clave)) + 1, actividadId: '', fotos: [] }]);
  const quitarFila = (clave: number) => setFilas((fs) => (fs.length > 1 ? fs.filter((f) => f.clave !== clave) : fs));

  const elegidas = useMemo(() => filas.filter((f) => f.actividadId && detalles[f.actividadId]), [filas, detalles]);
  const puedeAgregar = filas.every((f) => f.actividadId) && filas.length < actividades.length;

  const generar = async () => {
    if (generando) return;
    setGenerando(true);
    try {
      if (modo === 'COMPLETO') await descargarReporteVehiculo(vehiculoId);
      else
        await descargarReportePersonalizado(
          vehiculoId,
          elegidas.map((f) => ({ actividad: detalles[f.actividadId], fotosUrl: f.fotos })),
        );
      onClose();
    } catch (causa) {
      const e = comoErrorApp(causa);
      toast.error('Error', e.message || 'No se pudo generar el reporte');
    } finally {
      setGenerando(false);
    }
  };

  return (
    <ModalBase
      isOpen={isOpen}
      titulo="Reporte de la camioneta"
      subtitulo="Elige qué tipo de reporte quieres descargar"
      icono={VscFilePdf}
      onClose={generando ? () => undefined : onClose}
      ancho="lg"
      pie={
        <>
          <Boton type="button" onClick={onClose} cargando={generando} variante="secondary">
            Cancelar
          </Boton>
          <Boton
            type="button"
            onClick={generar}
            cargando={generando}
            disabled={modo === 'PERSONALIZADO' && elegidas.length === 0}
          >
            <VscFilePdf className="h-4 w-4" />
            {generando ? 'Generando…' : 'Descargar PDF'}
          </Boton>
        </>
      }
    >
      <div className="grid gap-2 sm:grid-cols-2">
        <Opcion
          activa={modo === 'COMPLETO'}
          titulo="Reporte completo"
          texto="Datos de la camioneta y todo su historial."
          onClick={() => setModo('COMPLETO')}
        />
        <Opcion
          activa={modo === 'PERSONALIZADO'}
          titulo="Reporte personalizado"
          texto="Solo las actividades que elijas, con las imágenes que quieras."
          onClick={() => setModo('PERSONALIZADO')}
        />
      </div>

      {modo === 'PERSONALIZADO' && (
        <div className="space-y-3">
          {actividades.length === 0 && <p className="text-gray-400">Esta camioneta todavía no tiene actividades.</p>}
          {actividades.length > 0 &&
            filas.map((f, i) => (
              <FilaActividadReporte
                key={f.clave}
                numero={i + 1}
                opciones={opcionesPara(f.actividadId)}
                actividadId={f.actividadId}
                detalle={detalles[f.actividadId]}
                cargando={cargandoDetalle === f.actividadId}
                fotosElegidas={f.fotos}
                onElegirActividad={(id) => elegir(f.clave, id)}
                onAlternarFoto={(url) => alternarFoto(f.clave, url)}
                onQuitar={filas.length > 1 ? () => quitarFila(f.clave) : undefined}
              />
            ))}
          {actividades.length > 0 && (
            <Boton type="button" onClick={agregarFila} disabled={!puedeAgregar} variante="secondary">
              <VscAdd className="h-4 w-4" />
              Agregar otra actividad
            </Boton>
          )}
        </div>
      )}
    </ModalBase>
  );
};

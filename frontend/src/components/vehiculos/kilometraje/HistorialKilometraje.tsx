import React, { useEffect, useState } from 'react';
import { VscCheck, VscDiscard, VscTrash } from 'react-icons/vsc';
import { LiaTruckPickupSolid } from 'react-icons/lia';
import { ModalBase } from '../../ui/ModalBase';
import { BotonFila, EstadoPill, type TonoFila } from '../../ui/TablaDatos';
import { useToast } from '../../../contexts/ToastContext';
import { comoErrorApp } from '../../../utils/errores';
import { fechaCorta } from '../../recepcion/fechas';
import {
  kilometrajeService,
  type AccionRevision,
  type EstadoLectura,
  type LecturaVehiculo,
  type VehiculoKm,
} from '../../../services/vehiculos/kilometraje.service';
import { ETIQUETA_MOTIVO, PUEDE_APROBARSE, km } from './textos';

const ESTADO: Record<EstadoLectura, { tono: TonoFila; texto: string }> = {
  VALIDA: { tono: 'ok', texto: 'Válida' },
  REVISAR: { tono: 'aviso', texto: 'Por revisar' },
  DESCARTADA: { tono: 'neutro', texto: 'Descartada' },
};

interface Props {
  vehiculo: VehiculoKm;
  puedeRevisar: boolean;
  onClose: () => void;
  onCambio: () => void;
}

export const HistorialKilometraje: React.FC<Props> = ({ vehiculo, puedeRevisar, onClose, onCambio }) => {
  const toast = useToast();
  const [lecturas, setLecturas] = useState<LecturaVehiculo[]>([]);
  const [cargando, setCargando] = useState(true);
  const [trabajando, setTrabajando] = useState<number | null>(null);

  const cargar = async () => {
    try {
      setLecturas(await kilometrajeService.historial(vehiculo.id));
    } catch (causa) {
      toast.error('No se pudo cargar el historial', comoErrorApp(causa)?.message);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargar();
  }, [vehiculo.id]);

  const revisar = async (l: LecturaVehiculo, accion: AccionRevision) => {
    setTrabajando(l.id);
    try {
      await kilometrajeService.revisar(l.id, accion);
      await cargar();
      onCambio();
    } catch (causa) {
      toast.error('No se pudo guardar', comoErrorApp(causa)?.message);
    } finally {
      setTrabajando(null);
    }
  };

  return (
    <ModalBase
      isOpen
      onClose={onClose}
      titulo={`Kilometraje · ${vehiculo.placa}`}
      subtitulo={vehiculo.nombre}
      icono={LiaTruckPickupSolid}
      ancho="lg"
    >
      {cargando ? (
        <p className="py-8 text-center text-sm text-body-color dark:text-body-color-dark">Cargando…</p>
      ) : lecturas.length === 0 ? (
        <p className="py-8 text-center text-sm text-body-color dark:text-body-color-dark">
          Esta camioneta todavía no tiene lecturas de la hoja.
        </p>
      ) : (
        <ul className="divide-y divide-stroke dark:divide-stroke-dark">
          {lecturas.map((l) => (
            <li key={l.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div className="min-w-0">
                <p className="text-sm font-bold text-black dark:text-white">{km(l.km)}</p>
                <p className="text-xs text-body-color dark:text-body-color-dark">
                  {fechaCorta(l.fecha)}
                  {l.responsable ? ` · ${l.responsable}` : ''}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <EstadoPill tono={ESTADO[l.estado].tono}>
                  {l.estado === 'REVISAR' && l.motivo ? ETIQUETA_MOTIVO[l.motivo] : ESTADO[l.estado].texto}
                </EstadoPill>
                {l.revision === 'APROBADA' && <EstadoPill tono="info">Aprobada</EstadoPill>}
                {puedeRevisar && (
                  <>
                    {l.estado === 'REVISAR' && l.motivo && PUEDE_APROBARSE.includes(l.motivo) && (
                      <BotonFila
                        icono={VscCheck}
                        titulo="Aprobar esta lectura"
                        tono="ok"
                        cargando={trabajando === l.id}
                        onClick={() => revisar(l, 'APROBAR')}
                      />
                    )}
                    {l.estado !== 'DESCARTADA' && (
                      <BotonFila
                        icono={VscTrash}
                        titulo="Descartar esta lectura"
                        tono="peligro"
                        cargando={trabajando === l.id}
                        onClick={() => revisar(l, 'DESCARTAR')}
                      />
                    )}
                    {(l.revision || l.estado === 'DESCARTADA') && (
                      <BotonFila
                        icono={VscDiscard}
                        titulo="Volver a evaluar"
                        tono="neutro"
                        cargando={trabajando === l.id}
                        onClick={() => revisar(l, 'RESTAURAR')}
                      />
                    )}
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </ModalBase>
  );
};

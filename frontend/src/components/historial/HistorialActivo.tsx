import React, { useEffect, useState } from 'react';
import { VscHistory } from 'react-icons/vsc';
import { movimientoService } from '../../services/activos/movimiento.service';
import { HistorialItem, HistorialTimeline } from './HistorialTimeline';
import { movimientoToItem, ordenarPorFechaDesc } from './adapters';

/** Historial de movimientos de un activo (se carga solo al mostrarse) */
export const HistorialActivo: React.FC<{ activoId: number | string }> = ({ activoId }) => {
  const [items, setItems] = useState<HistorialItem[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let vivo = true;
    setCargando(true);
    setError('');
    movimientoService
      .getAll({ activo_id: Number(activoId) })
      .then((movs) => vivo && setItems(ordenarPorFechaDesc((movs || []).map(movimientoToItem))))
      .catch(() => vivo && setError('No se pudo cargar el historial.'))
      .finally(() => vivo && setCargando(false));
    return () => {
      vivo = false;
    };
  }, [activoId]);

  return (
    <div className="rounded-xl border border-gray-200 bg-gray-50/50 p-4 dark:border-gray-700 dark:bg-gray-800/30">
      <h4 className="mb-4 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
        <VscHistory className="h-3.5 w-3.5" />
        Historial de movimientos
      </h4>
      {error ? (
        <p className="py-4 text-center text-xs font-semibold text-red-600 dark:text-red-400">{error}</p>
      ) : (
        <HistorialTimeline items={items} cargando={cargando} vacio="Este activo aún no tiene movimientos." />
      )}
    </div>
  );
};

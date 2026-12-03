import React from 'react';
import type { Id } from '../types';

export interface TrabajoMantenimiento {
  tipo_mantenimiento_id: Id;
  nota: string;
}

interface Props {
  tipos: { id: Id; nombre: string; detalle?: string | null }[];
  value: TrabajoMantenimiento[];
  onChange: (v: TrabajoMantenimiento[]) => void;
  error?: string;
}

/** Trabajos del mantenimiento: se eligen tipos (preventivo, cambio de aceite…) y se les puede agregar una nota */
export const DetalleMantenimiento: React.FC<Props> = ({ tipos, value, onChange, error }) => {
  const elegido = (id: Id) => value.find((x) => String(x.tipo_mantenimiento_id) === String(id));
  const alternar = (id: Id) =>
    onChange(elegido(id) ? value.filter((x) => String(x.tipo_mantenimiento_id) !== String(id)) : [...value, { tipo_mantenimiento_id: id, nota: '' }]);
  const nota = (id: Id, texto: string) => onChange(value.map((x) => (String(x.tipo_mantenimiento_id) === String(id) ? { ...x, nota: texto } : x)));

  return (
    <div>
      <p className="mb-2 text-xs font-bold text-black dark:text-white">Detalle del mantenimiento <span className="text-red-500">*</span></p>
      {error && <p className="mb-2 text-[11px] font-semibold text-red-600 dark:text-red-400">{error}</p>}
      <div className="flex flex-wrap gap-2">
        {tipos.map((t) => {
          const sel = !!elegido(t.id);
          return (
            <button
              key={t.id}
              type="button"
              aria-pressed={sel}
              title={t.detalle || undefined}
              onClick={() => alternar(t.id)}
              className={`rounded-full border px-4 py-1.5 text-xs font-bold transition-colors ${
                sel ? 'border-primary bg-primary text-white dark:border-white' : 'border-stroke text-body-color hover:border-primary dark:border-stroke-dark dark:text-body-color-dark'
              }`}
            >
              {t.nombre}
            </button>
          );
        })}
      </div>
      {value.length > 0 && (
        <ul className="mt-4 space-y-2.5">
          {value.map((x) => (
            <li key={x.tipo_mantenimiento_id} className="grid grid-cols-1 items-center gap-2 sm:grid-cols-[180px_1fr]">
              <span className="text-xs font-bold text-black dark:text-white">{tipos.find((t) => String(t.id) === String(x.tipo_mantenimiento_id))?.nombre}</span>
              <input className="campo" value={x.nota} onChange={(e) => nota(x.tipo_mantenimiento_id, e.target.value)} placeholder="Nota (opcional): marca de aceite, pieza a cambiar…" />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

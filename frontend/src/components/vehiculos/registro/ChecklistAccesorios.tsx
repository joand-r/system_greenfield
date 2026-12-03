import React from 'react';
import { VscCheck, VscClose } from 'react-icons/vsc';
import type { AccesorioOpcion } from '../types';

interface Props {
  accesorios: AccesorioOpcion[];
  /** accesorio id → tiene (true) / no tiene (false); sin valor = sin marcar */
  valores: Record<string, boolean | undefined>;
  onChange: (id: string, tiene: boolean) => void;
  error?: string;
}

/** Checklist de la revisión: cada accesorio "Tiene" o "No tiene" */
export const ChecklistAccesorios: React.FC<Props> = ({ accesorios, valores, onChange, error }) => (
  <div>
    <div className="mb-2 flex items-center justify-between">
      <p className="text-xs font-bold text-black dark:text-white">Accesorios del vehículo <span className="text-red-500">*</span></p>
      <span className="text-[11px] font-semibold text-body-color dark:text-body-color-dark">
        {Object.values(valores).filter((v) => v !== undefined).length} / {accesorios.length} revisados
      </span>
    </div>
    {error && <p className="mb-2 text-[11px] font-semibold text-red-600 dark:text-red-400">{error}</p>}
    {accesorios.length === 0 ? (
      <p className="rounded-xl border border-dashed border-stroke p-4 text-center text-xs text-body-color dark:border-stroke-dark dark:text-body-color-dark">
        No hay accesorios para este tipo de vehículo. Se agregan en Gestión → Accesorios.
      </p>
    ) : (
      <ul className="divide-y divide-stroke overflow-hidden rounded-2xl border border-stroke bg-white dark:divide-stroke-dark dark:border-stroke-dark dark:bg-dark">
        {accesorios.map((a) => {
          const v = valores[String(a.id)];
          return (
            <li key={a.id} className="flex items-center justify-between gap-3 px-4 py-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-black dark:text-white">{a.nombre}</p>
                {a.detalle && <p className="text-[11px] text-body-color dark:text-body-color-dark">{a.detalle}</p>}
              </div>
              <div className="flex shrink-0 gap-1.5" role="radiogroup" aria-label={a.nombre}>
                <button
                  type="button"
                  role="radio"
                  aria-checked={v === true}
                  onClick={() => onChange(String(a.id), true)}
                  className={`flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors ${
                    v === true ? 'border-emerald-600 bg-emerald-600 text-white' : 'border-stroke text-body-color hover:border-emerald-600 dark:border-stroke-dark dark:text-body-color-dark'
                  }`}
                >
                  <VscCheck className="h-3.5 w-3.5" /> Tiene
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={v === false}
                  onClick={() => onChange(String(a.id), false)}
                  className={`flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors ${
                    v === false ? 'border-red-600 bg-red-600 text-white' : 'border-stroke text-body-color hover:border-red-600 dark:border-stroke-dark dark:text-body-color-dark'
                  }`}
                >
                  <VscClose className="h-3.5 w-3.5" /> No tiene
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    )}
  </div>
);

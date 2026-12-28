import React from 'react';
import { VscCheck, VscClose } from 'react-icons/vsc';
import type { AccesorioOpcion } from '../types';
import { Chip } from '../../ui/Controles';

interface Props {
  accesorios: AccesorioOpcion[];
  valores: Record<string, boolean | undefined>;
  onChange: (id: string, tiene: boolean) => void;
  error?: string;
}

export const ChecklistAccesorios: React.FC<Props> = ({ accesorios, valores, onChange, error }) => (
  <div>
    <div className="mb-2 flex items-center justify-between">
      <p className="text-xs font-bold text-black dark:text-white">
        Accesorios del vehículo <span className="text-red-500">*</span>
      </p>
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
                <Chip
                  tono="ok"
                  forma="caja"
                  rol="radio"
                  activo={v === true}
                  type="button"
                  onClick={() => onChange(String(a.id), true)}
                >
                  <VscCheck className="h-3.5 w-3.5" /> Tiene
                </Chip>
                <Chip
                  tono="peligro"
                  forma="caja"
                  rol="radio"
                  activo={v === false}
                  type="button"
                  onClick={() => onChange(String(a.id), false)}
                >
                  <VscClose className="h-3.5 w-3.5" /> No tiene
                </Chip>
              </div>
            </li>
          );
        })}
      </ul>
    )}
  </div>
);

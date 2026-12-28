import React from 'react';
import { TIPOS_REGISTRABLES } from '../tipos';
import type { TipoActividad } from '../types';
import { BotonLibre } from '../../ui/Controles';

interface Props {
  value: TipoActividad | '';
  onChange: (t: TipoActividad) => void;
  error?: string;
}

export const SelectorTipoActividad: React.FC<Props> = ({ value, onChange, error }) => (
  <div>
    <p className="mb-2 text-xs font-bold text-black dark:text-white">
      Tipo de actividad <span className="text-red-500">*</span>
    </p>
    {error && <p className="mb-1.5 text-[11px] font-semibold text-red-600 dark:text-red-400">{error}</p>}
    <div role="radiogroup" aria-label="Tipo de actividad" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {TIPOS_REGISTRABLES.map((t) => {
        const sel = value === t.value;
        const Icono = t.icono;
        return (
          <BotonLibre
            key={t.value}
            type="button"
            role="radio"
            aria-checked={sel}
            onClick={() => onChange(t.value)}
            className={`flex flex-col items-center gap-2 rounded-xl border px-2 py-3 text-center transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
              sel
                ? 'border-primary bg-primary text-white shadow-btn dark:border-white'
                : 'border-stroke bg-white hover:border-primary/40 dark:border-stroke-dark dark:bg-dark dark:hover:border-white/30'
            }`}
          >
            <span
              className={`flex h-10 w-10 items-center justify-center rounded-lg ${sel ? 'bg-white/20 text-white' : 'bg-primary/10 text-primary dark:bg-white/10 dark:text-white'}`}
            >
              <Icono className="h-5 w-5" />
            </span>
            <p className={`text-xs font-bold ${sel ? 'text-white' : 'text-black dark:text-white'}`}>{t.label}</p>
          </BotonLibre>
        );
      })}
    </div>
  </div>
);

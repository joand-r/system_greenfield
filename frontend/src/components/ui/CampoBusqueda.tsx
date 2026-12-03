import React from 'react';
import { VscSearch } from 'react-icons/vsc';

interface Props {
  value: string;
  onChange: (valor: string) => void;
  placeholder: string;
  /** "normal": barras de filtros. "grande": buscador principal de una página (forma de píldora). */
  tamano?: 'normal' | 'grande';
  className?: string;
}

/** ÚNICO buscador del sistema (en tablas, listados y paneles). */
export const CampoBusqueda: React.FC<Props> = ({ value, onChange, placeholder, tamano = 'normal', className = '' }) => {
  const grande = tamano === 'grande';
  return (
    <div className={`relative ${className}`}>
      <VscSearch className={`pointer-events-none absolute top-1/2 -translate-y-1/2 text-body-color dark:text-body-color-dark ${grande ? 'left-5 text-lg' : 'left-3.5'}`} />
      <input
        type="text"
        role="searchbox"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className={
          grande
            ? 'h-12 w-full rounded-full border border-stroke bg-white pl-12 pr-5 text-sm font-medium text-black placeholder-body-color shadow-sm transition-all focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 dark:border-stroke-dark dark:bg-dark dark:text-white dark:focus:border-white/40 dark:focus:ring-white/10'
            : 'campo campo-sm pl-9 pr-4'
        }
      />
    </div>
  );
};

import { IconType } from 'react-icons';

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  icon?: IconType;
}

interface Props<T extends string> {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  'aria-label'?: string;
  className?: string;
}

/** Interruptor de 2 o más opciones (p. ej. "Línea de tiempo | Tabla") */
export function SegmentedSwitch<T extends string>({ options, value, onChange, className = '', ...rest }: Props<T>) {
  return (
    <div role="radiogroup" aria-label={rest['aria-label']} className={`inline-flex rounded-xl border border-stroke bg-gray-light/60 p-0.5 dark:border-stroke-dark dark:bg-white/5 ${className}`}>
      {options.map((o) => {
        const sel = o.value === value;
        const Icono = o.icon;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={sel}
            onClick={() => onChange(o.value)}
            className={`flex items-center gap-1.5 rounded-[10px] px-3 py-1.5 text-xs font-bold transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-primary dark:focus-visible:ring-white ${
              sel ? 'bg-primary text-white shadow-sm' : 'text-body-color hover:text-black dark:text-body-color-dark dark:hover:text-white'
            }`}
          >
            {Icono && <Icono className="h-3.5 w-3.5" />}
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

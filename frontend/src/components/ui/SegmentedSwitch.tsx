import { IconType } from 'react-icons';
import { Segmento } from './Controles';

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

export function SegmentedSwitch<T extends string>({ options, value, onChange, className = '', ...rest }: Props<T>) {
  return (
    <div
      role="radiogroup"
      aria-label={rest['aria-label']}
      className={`inline-flex rounded-xl border border-stroke bg-gray-light/60 p-0.5 dark:border-stroke-dark dark:bg-white/5 ${className}`}
    >
      {options.map((o) => (
        <Segmento
          key={o.value}
          variante="primario"
          rol="radio"
          activo={o.value === value}
          icono={o.icon}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </Segmento>
      ))}
    </div>
  );
}

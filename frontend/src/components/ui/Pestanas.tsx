import type { IconType } from 'react-icons';

export interface OpcionPestana<T extends string> {
  id: T;
  label: string;
  cantidad?: number;
  icono?: IconType;
}

interface Props<T extends string> {
  opciones: OpcionPestana<T>[];
  valor: T;
  onCambio: (id: T) => void;
  ariaLabel?: string;
  centrado?: boolean;
  className?: string;
}

export function Pestanas<T extends string>({
  opciones,
  valor,
  onCambio,
  ariaLabel = 'Secciones',
  centrado = false,
  className = '',
}: Props<T>) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={`flex max-w-full flex-wrap items-center gap-1 rounded-2xl border border-stroke bg-white p-1 shadow-sm dark:border-stroke-dark dark:bg-dark ${centrado ? 'mx-auto w-fit justify-center' : 'w-fit'} ${className}`}
    >
      {opciones.map(({ id, label, cantidad, icono: Icono }) => {
        const activa = valor === id;
        return (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={activa}
            data-activo={activa}
            onClick={() => onCambio(id)}
            className={`ctl inline-flex items-center gap-2 whitespace-nowrap rounded-xl px-3.5 py-2 text-sm font-semibold ${
              activa
                ? 'bg-primary text-white shadow-sm dark:bg-emerald-600'
                : 'text-body-color hover:bg-gray-light hover:text-black dark:text-body-color-dark dark:hover:bg-white/5 dark:hover:text-white'
            }`}
          >
            {Icono && <Icono className="h-4 w-4 shrink-0" aria-hidden="true" />}
            {label}
            {cantidad != null && (
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] font-bold leading-none ${
                  activa
                    ? 'bg-white/20 text-white'
                    : 'bg-gray-light text-body-color dark:bg-white/10 dark:text-body-color-dark'
                }`}
              >
                {cantidad}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

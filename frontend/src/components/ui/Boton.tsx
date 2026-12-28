import React from 'react';
import type { IconType } from 'react-icons';
import { VscAdd } from 'react-icons/vsc';

export type VarianteBoton = 'primary' | 'secondary' | 'soft' | 'danger' | 'exito' | 'aviso' | 'ghost' | 'vidrio';
export type TamanoBoton = 'sm' | 'md' | 'lg';
export type TonoBotonIcono =
  'neutro' | 'primario' | 'aviso' | 'peligro' | 'info' | 'ok' | 'peligroSolido' | 'avisoSolido' | 'oscuro' | 'claro';

const VARIANTE: Record<VarianteBoton, string> = {
  primary: 'btn-primary',
  secondary: 'btn-secondary',
  soft: 'btn-soft',
  danger: 'btn-danger',
  exito: 'btn-exito',
  aviso: 'btn-aviso',
  ghost: 'btn-ghost',
  vidrio: 'btn-vidrio',
};
const TAMANO: Record<TamanoBoton, string> = { sm: 'btn-sm', md: 'btn-md', lg: 'btn-lg' };
const TONO: Record<TonoBotonIcono, string> = {
  neutro: 'btn-ic-neutro',
  primario: 'btn-ic-primario',
  aviso: 'btn-ic-aviso',
  peligro: 'btn-ic-peligro',
  info: 'btn-ic-info',
  ok: 'btn-ic-ok',
  peligroSolido: 'btn-ic-peligro-solido',
  avisoSolido: 'btn-ic-aviso-solido',
  oscuro: 'btn-ic-oscuro',
  claro: 'btn-ic-claro',
};
const TAMANO_ICONO: Record<TamanoBoton, string> = { sm: 'btn-icono-sm', md: '', lg: 'btn-icono-lg' };
const LADO_ICONO: Record<TamanoBoton, string> = { sm: 'h-3.5 w-3.5', md: 'h-4 w-4', lg: 'h-5 w-5' };

export const Spinner: React.FC<{ className?: string }> = ({ className = 'h-4 w-4' }) => (
  <svg
    className={`shrink-0 animate-spin motion-reduce:animate-pulse ${className}`}
    viewBox="0 0 24 24"
    fill="none"
    aria-hidden="true"
  >
    <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="3" opacity="0.25" />
    <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
  </svg>
);

export interface BotonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: VarianteBoton;
  tamano?: TamanoBoton;
  cargando?: boolean;
  textoCargando?: React.ReactNode;
  icono?: IconType;
  iconoDerecha?: IconType;
  anchoCompleto?: boolean;
}

export const Boton = React.forwardRef<HTMLButtonElement, BotonProps>(
  (
    {
      variante = 'primary',
      tamano = 'md',
      cargando = false,
      textoCargando,
      icono: Icono,
      iconoDerecha: IconoDer,
      anchoCompleto,
      disabled,
      className = '',
      children,
      ...resto
    },
    ref,
  ) => (
    <button
      ref={ref}
      disabled={disabled || cargando}
      aria-busy={cargando || undefined}
      className={`btn ${TAMANO[tamano]} ${VARIANTE[variante]} ${anchoCompleto ? 'w-full' : ''} ${className}`
        .replace(/\s+/g, ' ')
        .trim()}
      {...resto}
    >
      {cargando ? (
        <Spinner className={LADO_ICONO[tamano]} />
      ) : (
        Icono && <Icono className={`shrink-0 ${LADO_ICONO[tamano]}`} aria-hidden="true" />
      )}
      {cargando && textoCargando !== undefined ? textoCargando : children}
      {!cargando && IconoDer && <IconoDer className={`shrink-0 ${LADO_ICONO[tamano]}`} aria-hidden="true" />}
    </button>
  ),
);
Boton.displayName = 'Boton';

export interface BotonIconoProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'title'> {
  etiqueta: string;
  icono?: IconType;
  tono?: TonoBotonIcono;
  tamano?: TamanoBoton;
  cargando?: boolean;
  redondo?: boolean;
}

export const BotonIcono = React.forwardRef<HTMLButtonElement, BotonIconoProps>(
  (
    {
      etiqueta,
      icono: Icono,
      tono = 'neutro',
      tamano = 'md',
      cargando = false,
      redondo = false,
      disabled,
      className = '',
      children,
      type = 'button',
      ...resto
    },
    ref,
  ) => (
    <button
      ref={ref}
      type={type}
      title={etiqueta}
      aria-label={etiqueta}
      disabled={disabled || cargando}
      aria-busy={cargando || undefined}
      className={`btn-icono ${TAMANO_ICONO[tamano]} ${TONO[tono]} ${redondo ? 'rounded-full' : ''} ${className}`
        .replace(/\s+/g, ' ')
        .trim()}
      {...resto}
    >
      {cargando ? (
        <Spinner className={LADO_ICONO[tamano]} />
      ) : (
        (children ?? (Icono && <Icono className={LADO_ICONO[tamano]} aria-hidden="true" />))
      )}
    </button>
  ),
);
BotonIcono.displayName = 'BotonIcono';

export type BotonNuevoProps = Omit<BotonProps, 'icono' | 'iconoDerecha' | 'variante'>;

export const BotonNuevo = React.forwardRef<HTMLButtonElement, BotonNuevoProps>(({ type = 'button', ...resto }, ref) => (
  <Boton ref={ref} type={type} variante="primary" icono={VscAdd} {...resto} />
));
BotonNuevo.displayName = 'BotonNuevo';

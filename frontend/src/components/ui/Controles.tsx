import React from 'react';
import type { IconType } from 'react-icons';
import { Spinner } from './Boton';

type Rol = 'toggle' | 'radio' | 'tab';

const seleccion = (rol: Rol, activo: boolean) =>
  rol === 'tab'
    ? { role: 'tab', 'aria-selected': activo }
    : rol === 'radio'
      ? { role: 'radio', 'aria-checked': activo }
      : { 'aria-pressed': activo };

const unir = (...partes: Array<string | false | undefined>) =>
  partes.filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();

type AtributosBoton = React.ButtonHTMLAttributes<HTMLButtonElement>;

interface BaseControl extends AtributosBoton {
  activo?: boolean;
  rol?: Rol;
  cargando?: boolean;
}

export type TonoChip = 'primario' | 'neutro' | 'indigo' | 'azul' | 'violeta' | 'ok' | 'peligro';
const TONO_CHIP: Record<TonoChip, string> = {
  primario: '',
  neutro: 'chip-neutro',
  indigo: 'chip-indigo',
  azul: 'chip-azul',
  violeta: 'chip-violeta',
  ok: 'chip-ok',
  peligro: 'chip-peligro',
};

export interface ChipProps extends BaseControl {
  tono?: TonoChip;
  forma?: 'pildora' | 'caja';
  tamano?: 'sm' | 'md';
  icono?: IconType;
}

export const Chip = React.forwardRef<HTMLButtonElement, ChipProps>(
  (
    {
      activo = false,
      rol = 'toggle',
      tono = 'primario',
      forma = 'pildora',
      tamano = 'md',
      icono: Icono,
      cargando = false,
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
      data-activo={activo}
      disabled={disabled || cargando}
      aria-busy={cargando || undefined}
      {...seleccion(rol, activo)}
      className={unir(
        'ctl chip',
        tamano === 'sm' && 'chip-sm',
        forma === 'caja' && 'chip-caja',
        TONO_CHIP[tono],
        className,
      )}
      {...resto}
    >
      {cargando ? (
        <Spinner className="h-3.5 w-3.5" />
      ) : (
        Icono && <Icono className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      )}
      {children}
    </button>
  ),
);
Chip.displayName = 'Chip';

export interface SegmentoProps extends BaseControl {
  variante?: 'claro' | 'primario';
  icono?: IconType;
}

export const Segmento = React.forwardRef<HTMLButtonElement, SegmentoProps>(
  (
    {
      activo = false,
      rol = 'tab',
      variante = 'claro',
      icono: Icono,
      cargando = false,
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
      data-activo={activo}
      disabled={disabled || cargando}
      aria-busy={cargando || undefined}
      {...seleccion(rol, activo)}
      className={unir('ctl segmento', variante === 'primario' && 'segmento-primario', className)}
      {...resto}
    >
      {cargando ? (
        <Spinner className="h-3.5 w-3.5" />
      ) : (
        Icono && <Icono className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      )}
      {children}
    </button>
  ),
);
Segmento.displayName = 'Segmento';

export interface PestanaProps extends Omit<BaseControl, 'activo'> {
  activa?: boolean;
  contador?: React.ReactNode;
}

export const Pestana = React.forwardRef<HTMLButtonElement, PestanaProps>(
  (
    {
      activa = false,
      contador,
      rol = 'tab',
      cargando = false,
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
      data-activo={activa}
      disabled={disabled || cargando}
      aria-busy={cargando || undefined}
      {...seleccion(rol, activa)}
      className={unir('ctl pestana', className)}
      {...resto}
    >
      {children}
      {contador !== undefined && <span className="pestana-contador ml-1.5 text-[11px]">{contador}</span>}
      {activa && <span className="absolute inset-x-3 top-0 h-0.5 rounded-full bg-primary dark:bg-white" />}
    </button>
  ),
);
Pestana.displayName = 'Pestana';

export interface InterruptorProps extends Omit<AtributosBoton, 'title' | 'role'> {
  activo: boolean;
  etiqueta: string;
}

export const Interruptor = React.forwardRef<HTMLButtonElement, InterruptorProps>(
  ({ activo, etiqueta, disabled, className = '', children, type = 'button', ...resto }, ref) => (
    <button
      ref={ref}
      type={type}
      role="switch"
      aria-checked={activo}
      aria-label={etiqueta}
      title={etiqueta}
      disabled={disabled}
      className={unir('ctl interruptor', className)}
      {...resto}
    >
      <span className="interruptor-perilla">{children}</span>
    </button>
  ),
);
Interruptor.displayName = 'Interruptor';

export type TonoLink = 'primario' | 'neutro' | 'aviso' | 'peligro';
const TONO_LINK: Record<TonoLink, string> = {
  primario: 'btn-link-primario',
  neutro: 'btn-link-neutro',
  aviso: 'btn-link-aviso',
  peligro: 'btn-link-peligro',
};

export interface BotonLinkProps extends Omit<BaseControl, 'activo' | 'rol'> {
  tono?: TonoLink;
  tamano?: 'xs' | 'sm';
  subrayado?: boolean;
  icono?: IconType;
}

export const BotonLink = React.forwardRef<HTMLButtonElement, BotonLinkProps>(
  (
    {
      tono = 'primario',
      tamano = 'sm',
      subrayado = false,
      icono: Icono,
      cargando = false,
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
      disabled={disabled || cargando}
      aria-busy={cargando || undefined}
      className={unir(
        'ctl btn-link',
        tamano === 'xs' ? 'text-[11px]' : 'text-xs',
        subrayado && 'underline',
        TONO_LINK[tono],
        className,
      )}
      {...resto}
    >
      {cargando ? (
        <Spinner className="h-3.5 w-3.5" />
      ) : (
        Icono && <Icono className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      )}
      {children}
    </button>
  ),
);
BotonLink.displayName = 'BotonLink';

export interface BotonTarjetaProps extends BaseControl {
  variante?: 'tarjeta' | 'fila' | 'plano';
}

export const BotonTarjeta = React.forwardRef<HTMLButtonElement, BotonTarjetaProps>(
  (
    {
      activo,
      rol,
      variante = 'tarjeta',
      cargando = false,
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
      data-activo={activo === undefined ? undefined : activo}
      disabled={disabled || cargando}
      aria-busy={cargando || undefined}
      {...(rol && activo !== undefined ? seleccion(rol, activo) : {})}
      className={unir(
        'ctl',
        variante === 'tarjeta' ? 'btn-tarjeta' : variante === 'fila' ? 'btn-fila' : 'btn-plano',
        className,
      )}
      {...resto}
    >
      {children}
    </button>
  ),
);
BotonTarjeta.displayName = 'BotonTarjeta';

export interface BotonVidrioProps extends BaseControl {
  icono?: IconType;
}

export const BotonVidrio = React.forwardRef<HTMLButtonElement, BotonVidrioProps>(
  (
    {
      activo,
      rol = 'toggle',
      icono: Icono,
      cargando = false,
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
      data-activo={activo === undefined ? undefined : activo}
      disabled={disabled || cargando}
      aria-busy={cargando || undefined}
      {...(activo === undefined ? {} : seleccion(rol, activo))}
      className={unir('ctl vidrio-chip', activo && 'vidrio-chip-activo', className)}
      {...resto}
    >
      {cargando ? (
        <Spinner className="h-3.5 w-3.5" />
      ) : (
        Icono && <Icono className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      )}
      {children}
    </button>
  ),
);
BotonVidrio.displayName = 'BotonVidrio';

export type BotonLibreProps = BaseControl;

export const BotonLibre = React.forwardRef<HTMLButtonElement, BotonLibreProps>(
  ({ activo, rol, cargando = false, disabled, className = '', children, type = 'button', ...resto }, ref) => (
    <button
      ref={ref}
      type={type}
      data-activo={activo === undefined ? undefined : activo}
      disabled={disabled || cargando}
      aria-busy={cargando || undefined}
      {...(rol && activo !== undefined ? seleccion(rol, activo) : {})}
      className={unir('ctl', className)}
      {...resto}
    >
      {children}
    </button>
  ),
);
BotonLibre.displayName = 'BotonLibre';

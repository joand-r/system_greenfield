import React from 'react';
import type { IconType } from 'react-icons';
import { Spinner } from './Boton';

/**
 * CONTROLES CLICABLES QUE NO SON "BOTÓN DE ACCIÓN" (complementan a <Boton> y <BotonIcono>).
 * Todos tienen los mismos 6 estados: Default, Hover, Active (al presionar), Focus (teclado), Disabled y Loading.
 *
 *   <Chip activo={filtro === 'x'} onClick={…}>Este mes</Chip>              filtro / opción tipo píldora
 *   <Segmento activo={vista === 'a'} onClick={…}>Lista</Segmento>          pestaña dentro de un grupo (fondo gris)
 *   <Pestana activa={sel} contador={12} onClick={…}>Lotes</Pestana>        pestaña con línea arriba (paneles)
 *   <Interruptor activo={on} etiqueta="Permitir" onClick={…} />            switch de encendido/apagado
 *   <BotonLink icono={VscAdd} onClick={…}>Nuevo plan</BotonLink>           acción en forma de texto
 *   <BotonTarjeta variante="tarjeta" className="p-5" onClick={…}>…</BotonTarjeta>   tarjeta o fila que se pulsa
 *   <BotonVidrio activo={…}>Capa</BotonVidrio>                             chip translúcido de los mapas (Trials)
 *   <BotonLibre className="…">…</BotonLibre>                               cualquier otro botón con aspecto propio:
 *                                                                          solo aporta Focus, Active, Disabled y Loading
 *
 * `activo` marca el elemento elegido: pone aria-pressed / aria-checked / aria-selected según `rol`.
 * Todos usan type="button" por defecto (no envían el formulario por accidente).
 */

type Rol = 'toggle' | 'radio' | 'tab';

const seleccion = (rol: Rol, activo: boolean) =>
  rol === 'tab' ? { role: 'tab', 'aria-selected': activo } : rol === 'radio' ? { role: 'radio', 'aria-checked': activo } : { 'aria-pressed': activo };

const unir = (...partes: Array<string | false | undefined>) => partes.filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();

type AtributosBoton = React.ButtonHTMLAttributes<HTMLButtonElement>;

interface BaseControl extends AtributosBoton {
  /** Elemento elegido (filtro activo, pestaña abierta…) */
  activo?: boolean;
  /** Cómo se lo cuenta a los lectores de pantalla. toggle = aria-pressed, radio = aria-checked, tab = aria-selected */
  rol?: Rol;
  /** Loading: spinner + deshabilitado + aria-busy */
  cargando?: boolean;
}

/* ------------------------------------------------------------------ Chip */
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
  /** pildora = redondeado completo · caja = esquinas suaves con borde */
  forma?: 'pildora' | 'caja';
  tamano?: 'sm' | 'md';
  icono?: IconType;
}

export const Chip = React.forwardRef<HTMLButtonElement, ChipProps>(
  ({ activo = false, rol = 'toggle', tono = 'primario', forma = 'pildora', tamano = 'md', icono: Icono, cargando = false, disabled, className = '', children, type = 'button', ...resto }, ref) => (
    <button
      ref={ref}
      type={type}
      data-activo={activo}
      disabled={disabled || cargando}
      aria-busy={cargando || undefined}
      {...seleccion(rol, activo)}
      className={unir('ctl chip', tamano === 'sm' && 'chip-sm', forma === 'caja' && 'chip-caja', TONO_CHIP[tono], className)}
      {...resto}
    >
      {cargando ? <Spinner className="h-3.5 w-3.5" /> : Icono && <Icono className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
      {children}
    </button>
  ),
);
Chip.displayName = 'Chip';

/* -------------------------------------------------------------- Segmento */
export interface SegmentoProps extends BaseControl {
  /** claro = elegido en blanco (grupos grises) · primario = elegido en verde */
  variante?: 'claro' | 'primario';
  icono?: IconType;
}

/** Una opción dentro de un grupo de pestañas/opciones con fondo gris (ver <Pestanas> y <SegmentedSwitch>) */
export const Segmento = React.forwardRef<HTMLButtonElement, SegmentoProps>(
  ({ activo = false, rol = 'tab', variante = 'claro', icono: Icono, cargando = false, disabled, className = '', children, type = 'button', ...resto }, ref) => (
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
      {cargando ? <Spinner className="h-3.5 w-3.5" /> : Icono && <Icono className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
      {children}
    </button>
  ),
);
Segmento.displayName = 'Segmento';

/* --------------------------------------------------------------- Pestana */
export interface PestanaProps extends Omit<BaseControl, 'activo'> {
  activa?: boolean;
  /** Número o texto pequeño a la derecha (cantidad de elementos) */
  contador?: React.ReactNode;
}

/** Pestaña con una línea arriba cuando está elegida (franjas de módulos, lugares, planes…) */
export const Pestana = React.forwardRef<HTMLButtonElement, PestanaProps>(
  ({ activa = false, contador, rol = 'tab', cargando = false, disabled, className = '', children, type = 'button', ...resto }, ref) => (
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

/* ----------------------------------------------------------- Interruptor */
export interface InterruptorProps extends Omit<AtributosBoton, 'title' | 'role'> {
  activo: boolean;
  /** Qué enciende o apaga (tooltip y lectores de pantalla) */
  etiqueta: string;
}

/** Switch. Lo que pongas como hijo (un icono) se dibuja dentro de la perilla. */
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

/* ------------------------------------------------------------- BotonLink */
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
  /** Subrayado siempre (por defecto solo al pasar el mouse) */
  subrayado?: boolean;
  icono?: IconType;
}

export const BotonLink = React.forwardRef<HTMLButtonElement, BotonLinkProps>(
  ({ tono = 'primario', tamano = 'sm', subrayado = false, icono: Icono, cargando = false, disabled, className = '', children, type = 'button', ...resto }, ref) => (
    <button
      ref={ref}
      type={type}
      disabled={disabled || cargando}
      aria-busy={cargando || undefined}
      className={unir('ctl btn-link', tamano === 'xs' ? 'text-[11px]' : 'text-xs', subrayado && 'underline', TONO_LINK[tono], className)}
      {...resto}
    >
      {cargando ? <Spinner className="h-3.5 w-3.5" /> : Icono && <Icono className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
      {children}
    </button>
  ),
);
BotonLink.displayName = 'BotonLink';

/* ----------------------------------------------------------- BotonTarjeta */
export interface BotonTarjetaProps extends BaseControl {
  /** tarjeta = caja con borde · fila = fila de lista · plano = solo texto/zonas pulsables */
  variante?: 'tarjeta' | 'fila' | 'plano';
}

/** Tarjeta o fila entera que se pulsa. El tamaño y el espaciado los pones tú con className (p-5, flex, gap-4…). */
export const BotonTarjeta = React.forwardRef<HTMLButtonElement, BotonTarjetaProps>(
  ({ activo, rol, variante = 'tarjeta', cargando = false, disabled, className = '', children, type = 'button', ...resto }, ref) => (
    <button
      ref={ref}
      type={type}
      data-activo={activo === undefined ? undefined : activo}
      disabled={disabled || cargando}
      aria-busy={cargando || undefined}
      {...(rol && activo !== undefined ? seleccion(rol, activo) : {})}
      className={unir('ctl', variante === 'tarjeta' ? 'btn-tarjeta' : variante === 'fila' ? 'btn-fila' : 'btn-plano', className)}
      {...resto}
    >
      {children}
    </button>
  ),
);
BotonTarjeta.displayName = 'BotonTarjeta';

/* ------------------------------------------------------------ BotonVidrio */
export interface BotonVidrioProps extends BaseControl {
  icono?: IconType;
}

/** Chip translúcido de los mapas (módulo Trials). Con `activo` es un filtro que se enciende; sin `activo`, una acción. */
export const BotonVidrio = React.forwardRef<HTMLButtonElement, BotonVidrioProps>(
  ({ activo, rol = 'toggle', icono: Icono, cargando = false, disabled, className = '', children, type = 'button', ...resto }, ref) => (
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
      {cargando ? <Spinner className="h-3.5 w-3.5" /> : Icono && <Icono className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
      {children}
    </button>
  ),
);
BotonVidrio.displayName = 'BotonVidrio';

/* ------------------------------------------------------------- BotonLibre */
export interface BotonLibreProps extends BaseControl {}

/**
 * Botón con aspecto propio (menú lateral, tarjetas del carrusel, puntos, herramientas del mapa…).
 * Tú pones el aspecto y el Hover con className; el componente aporta Focus, Active, Disabled y Loading.
 */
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

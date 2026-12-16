import React from 'react';
import type { IconType } from 'react-icons';

/**
 * BOTONES DE LA APP (una sola fuente de verdad). Úsalos directamente; no armes botones con clases sueltas.
 *
 *   <Boton variante="primary" tamano="md" icono={VscAdd}>Nuevo</Boton>
 *   <Boton variante="danger" cargando={guardando} textoCargando="Eliminando…" onClick={…}>Eliminar</Boton>
 *   <BotonIcono icono={VscEdit} etiqueta="Editar" tono="aviso" onClick={…} />
 *
 * Estados (iguales en claro y oscuro):
 *   Default   → reposo
 *   Hover     → un tono más claro/oscuro (solo si está habilitado)
 *   Active    → al presionar: se achica un poco y oscurece (solo si está habilitado)
 *   Focus     → anillo visible al navegar con teclado (Tab)
 *   Disabled  → `disabled`: opaco, sin hover/active y con cursor de "no permitido"
 *   Loading   → `cargando`: muestra un spinner, se deshabilita solo y marca aria-busy
 *
 * `type` funciona igual que en <button>: si no lo pones dentro de un <form>, envía el formulario.
 */

export type VarianteBoton = 'primary' | 'secondary' | 'soft' | 'danger' | 'exito' | 'aviso' | 'ghost' | 'vidrio';
export type TamanoBoton = 'sm' | 'md' | 'lg';
export type TonoBotonIcono =
  | 'neutro' | 'primario' | 'aviso' | 'peligro' | 'info' | 'ok'
  // con fondo de color (sobre fotos o en filas): peligroSolido, avisoSolido, oscuro; claro = para fondos oscuros fijos
  | 'peligroSolido' | 'avisoSolido' | 'oscuro' | 'claro';

// Las clases van completas (no armadas con `btn-${x}`) para que Tailwind las detecte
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

/** Rueda de carga (hereda el color del texto) */
export const Spinner: React.FC<{ className?: string }> = ({ className = 'h-4 w-4' }) => (
  <svg className={`shrink-0 animate-spin motion-reduce:animate-pulse ${className}`} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="3" opacity="0.25" />
    <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
  </svg>
);

export interface BotonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: VarianteBoton;
  tamano?: TamanoBoton;
  /** Estado Loading: spinner + botón deshabilitado + aria-busy */
  cargando?: boolean;
  /** Texto que reemplaza al contenido mientras carga ("Guardando…") */
  textoCargando?: React.ReactNode;
  icono?: IconType;
  iconoDerecha?: IconType;
  anchoCompleto?: boolean;
}

export const Boton = React.forwardRef<HTMLButtonElement, BotonProps>(
  ({ variante = 'primary', tamano = 'md', cargando = false, textoCargando, icono: Icono, iconoDerecha: IconoDer, anchoCompleto, disabled, className = '', children, ...resto }, ref) => (
    <button
      ref={ref}
      disabled={disabled || cargando}
      aria-busy={cargando || undefined}
      className={`btn ${TAMANO[tamano]} ${VARIANTE[variante]} ${anchoCompleto ? 'w-full' : ''} ${className}`.replace(/\s+/g, ' ').trim()}
      {...resto}
    >
      {cargando ? <Spinner className={LADO_ICONO[tamano]} /> : Icono && <Icono className={`shrink-0 ${LADO_ICONO[tamano]}`} aria-hidden="true" />}
      {cargando && textoCargando !== undefined ? textoCargando : children}
      {!cargando && IconoDer && <IconoDer className={`shrink-0 ${LADO_ICONO[tamano]}`} aria-hidden="true" />}
    </button>
  ),
);
Boton.displayName = 'Boton';

export interface BotonIconoProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'title'> {
  /** Qué hace el botón: se usa de tooltip y de nombre para lectores de pantalla */
  etiqueta: string;
  icono?: IconType;
  tono?: TonoBotonIcono;
  tamano?: TamanoBoton;
  cargando?: boolean;
  /** Forma de círculo (por defecto, esquinas redondeadas) */
  redondo?: boolean;
}

/** Botón de solo icono. Pasa `icono` o, si necesitas otro dibujo, el icono como hijo. */
export const BotonIcono = React.forwardRef<HTMLButtonElement, BotonIconoProps>(
  ({ etiqueta, icono: Icono, tono = 'neutro', tamano = 'md', cargando = false, redondo = false, disabled, className = '', children, type = 'button', ...resto }, ref) => (
    <button
      ref={ref}
      type={type}
      title={etiqueta}
      aria-label={etiqueta}
      disabled={disabled || cargando}
      aria-busy={cargando || undefined}
      className={`btn-icono ${TAMANO_ICONO[tamano]} ${TONO[tono]} ${redondo ? 'rounded-full' : ''} ${className}`.replace(/\s+/g, ' ').trim()}
      {...resto}
    >
      {cargando ? <Spinner className={LADO_ICONO[tamano]} /> : (children ?? (Icono && <Icono className={LADO_ICONO[tamano]} aria-hidden="true" />))}
    </button>
  ),
);
BotonIcono.displayName = 'BotonIcono';

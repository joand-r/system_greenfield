import React from 'react';

interface Props {
  /** "pantalla": cubre toda la pantalla (guardar, borrar, portada). "bloque": ocupa solo su espacio dentro de una tarjeta. */
  variante?: 'pantalla' | 'bloque';
  mensaje?: string;
}

/** Anillo verde: gira, y con "reducir movimiento" solo late suavemente */
const Anillo: React.FC = () => (
  <span className="relative flex h-12 w-12 items-center justify-center" aria-hidden="true">
    <span className="absolute inset-0 rounded-full border-4 border-primary/15 dark:border-white/15" />
    <span className="absolute inset-0 animate-spin rounded-full border-4 border-transparent border-t-primary motion-reduce:animate-pulse dark:border-t-white" />
    <img src="/images/logo/greenfield-negro.png" alt="" className="h-6 w-6 object-contain dark:hidden" />
    <img src="/images/logo/greenfield-blanco.png" alt="" className="hidden h-6 w-6 object-contain dark:block" />
  </span>
);

/**
 * Indicador de carga con el mismo estilo de las tarjetas del sistema.
 * Para listados y paneles se siguen usando los skeletons; este se usa al guardar/borrar, al abrir la portada y en bloques cortos.
 */
export const Loading: React.FC<Props> = ({ variante = 'pantalla', mensaje = 'Cargando' }) => {
  const contenido = (
    <div role="status" aria-live="polite" className="flex flex-col items-center gap-3 font-fruitela">
      <Anillo />
      <p className="font-titulo text-sm font-bold text-black dark:text-white">{mensaje}…</p>
    </div>
  );

  if (variante === 'bloque') {
    return <div className="flex w-full items-center justify-center py-12">{contenido}</div>;
  }

  return (
    <div className="fixed inset-0 z-[999999] flex items-center justify-center bg-black/40 animate-fadeIn">
      <div className="tarjeta min-w-[200px] px-10 py-7 shadow-2xl">{contenido}</div>
    </div>
  );
};

export default Loading;

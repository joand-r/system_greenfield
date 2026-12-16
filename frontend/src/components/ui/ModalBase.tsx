import React from 'react';
import { createPortal } from 'react-dom';
import { VscClose } from 'react-icons/vsc';
import type { IconType } from 'react-icons';
import { BotonIcono } from './Boton';

interface Props {
  isOpen: boolean;
  titulo: string;
  subtitulo?: string;
  icono?: IconType;
  onClose: () => void;
  /** Botones del pie (Cancelar / Guardar) */
  pie?: React.ReactNode;
  /** Si se pasa, el contenido va dentro de un <form> */
  onSubmit?: (e: React.FormEvent) => void;
  ancho?: 'md' | 'lg' | 'xl';
  children: React.ReactNode;
}

/** Estructura común de los modales (mismo estilo que los modales de catálogos) */
export const ModalBase: React.FC<Props> = ({ isOpen, titulo, subtitulo, icono: Icono, onClose, pie, onSubmit, ancho = 'md', children }) => {
  if (!isOpen) return null;
  const cuerpo = (
    <>
      <div className="space-y-4 p-6 text-xs">{children}</div>
      {pie && <div className="flex items-center justify-end gap-2 border-t border-gray-200 bg-gray-50/50 px-6 py-4 text-xs dark:border-white/15 dark:bg-white/[0.06]">{pie}</div>}
    </>
  );
  // En el <body>: así el fondo cubre toda la pantalla aunque algún contenedor tenga transformaciones o filtros
  return createPortal(
    <div className="fixed inset-0 z-[99999] my-auto flex items-center justify-center overflow-y-auto bg-black/60 p-3 font-fruitela backdrop-blur-xs sm:p-4" onMouseDown={onClose}>
      <div
        className={`relative my-auto w-full ${ancho === 'xl' ? 'max-w-5xl' : ancho === 'lg' ? 'max-w-2xl' : 'max-w-md'} modal-base overflow-hidden rounded-3xl border border-black/10 bg-white shadow-2xl dark:border-white/20 dark:bg-dark`}
        onMouseDown={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={titulo}
      >
        <div className="flex items-center justify-between border-b border-gray-200 bg-gray-50/50 px-6 py-4 dark:border-white/15 dark:bg-white/[0.06]">
          <div className="flex items-center gap-2.5">
            {Icono && (
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary dark:bg-emerald-500/20 dark:text-emerald-300">
                <Icono className="h-5 w-5" />
              </div>
            )}
            <div>
              <h3 className="text-base font-bold leading-tight text-black dark:text-white">{titulo}</h3>
              {subtitulo && <p className="text-[11px] text-gray-500 dark:text-gray-300">{subtitulo}</p>}
            </div>
          </div>
          <BotonIcono type="button" onClick={onClose} etiqueta="Cerrar">
            <VscClose className="h-5 w-5" />
          </BotonIcono>
        </div>
        {onSubmit ? <form onSubmit={onSubmit}>{cuerpo}</form> : cuerpo}
      </div>
    </div>,
    document.body,
  );
};

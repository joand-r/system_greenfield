import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { VscClose } from 'react-icons/vsc';
import type { IconType } from 'react-icons';

import { BotonIcono } from './Boton';

const ENFOCABLES =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

interface Props {
  isOpen: boolean;
  titulo: string;
  subtitulo?: string;
  icono?: IconType;
  onClose: () => void;
  pie?: React.ReactNode;
  onSubmit?: (e: React.FormEvent) => void;
  ancho?: 'md' | 'lg' | 'xl';
  children: React.ReactNode;
}

export const ModalBase: React.FC<Props> = ({
  isOpen,
  titulo,
  subtitulo,
  icono: Icono,
  onClose,
  pie,
  onSubmit,
  ancho = 'md',
  children,
}) => {
  const dialogoRef = useRef<HTMLDivElement>(null);
  const cerrarRef = useRef(onClose);

  useEffect(() => {
    cerrarRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!isOpen) return;
    const previo = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    dialogoRef.current?.focus();
    const alTeclear = (e: KeyboardEvent) => {
      const dialogo = dialogoRef.current;
      if (!dialogo) return;
      const abiertos = document.querySelectorAll('[role="dialog"]');
      if (abiertos[abiertos.length - 1] !== dialogo) return;
      if (e.key === 'Escape') {
        e.stopPropagation();
        cerrarRef.current();
        return;
      }
      if (e.key !== 'Tab') return;
      const lista = Array.from(dialogo.querySelectorAll<HTMLElement>(ENFOCABLES)).filter(
        (el) => el.offsetParent !== null,
      );
      if (lista.length === 0) {
        e.preventDefault();
        return;
      }
      const primero = lista[0];
      const ultimo = lista[lista.length - 1];
      if (e.shiftKey && (document.activeElement === primero || document.activeElement === dialogo)) {
        e.preventDefault();
        ultimo.focus();
      } else if (!e.shiftKey && document.activeElement === ultimo) {
        e.preventDefault();
        primero.focus();
      }
    };
    document.addEventListener('keydown', alTeclear);
    return () => {
      document.removeEventListener('keydown', alTeclear);
      if (previo && document.contains(previo)) previo.focus();
    };
  }, [isOpen]);

  if (!isOpen) return null;
  const cuerpo = (
    <>
      <div className="space-y-4 p-6 text-xs">{children}</div>
      {pie && (
        <div className="flex items-center justify-end gap-2 border-t border-gray-200 bg-gray-50/50 px-6 py-4 text-xs dark:border-white/15 dark:bg-white/[0.06]">
          {pie}
        </div>
      )}
    </>
  );
  return createPortal(
    <div
      className="fixed inset-0 z-[99999] my-auto flex items-center justify-center overflow-y-auto bg-black/60 p-3 font-fruitela backdrop-blur-xs sm:p-4"
      onMouseDown={onClose}
    >
      <div
        ref={dialogoRef}
        tabIndex={-1}
        className={`relative my-auto w-full ${ancho === 'xl' ? 'max-w-5xl' : ancho === 'lg' ? 'max-w-2xl' : 'max-w-md'} modal-base overflow-hidden rounded-3xl outline-none border border-black/10 bg-white shadow-2xl dark:border-white/20 dark:bg-dark`}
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

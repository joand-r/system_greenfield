import { useEffect } from 'react';

/** Ejecuta `onEscape` cuando se presiona Escape mientras `activo` es true (ideal para cerrar modales) */
export const useEscapeKey = (activo: boolean, onEscape: () => void) => {
  useEffect(() => {
    if (!activo) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onEscape();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [activo, onEscape]);
};

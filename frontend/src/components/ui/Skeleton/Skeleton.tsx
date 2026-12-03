import React from 'react';

interface Props {
  className?: string;
  /** "auto": gris claro / gris oscuro según el tema. "oscuro": para fondos oscuros fijos (video, tarjetas con foto). */
  tono?: 'auto' | 'oscuro';
  /** Forma redonda (avatares, íconos) */
  circulo?: boolean;
}

/** Bloque gris con destello que se mueve. Es la base de todos los skeletons del sistema. */
export const Skeleton: React.FC<Props> = ({ className = '', tono = 'auto', circulo = false }) => {
  const fondo = tono === 'oscuro' ? 'bg-white/10' : 'bg-gray-200 dark:bg-white/10';
  const brillo = tono === 'oscuro' ? 'via-white/10' : 'via-white/70 dark:via-white/10';
  return (
    <span aria-hidden="true" className={`relative block overflow-hidden ${circulo ? 'rounded-full' : 'rounded-md'} ${fondo} ${className}`}>
      <span className={`animate-shimmer absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent ${brillo} to-transparent`} />
    </span>
  );
};

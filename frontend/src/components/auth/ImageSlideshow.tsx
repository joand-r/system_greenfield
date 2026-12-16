import React, { useCallback, useEffect, useRef, useState } from 'react';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';
import { BotonLibre } from '../ui/Controles';

const FUNDIDO_MS = 1800;

interface Props {
  imagenes: string[];
  intervaloMs?: number;
  /** Contenido que se dibuja encima (textos, etc.) */
  children?: React.ReactNode;
  className?: string;
}

/** Fotos que se funden entre sí, con puntos para elegir una. Sin fotos muestra un fondo verde liso. */
export const ImageSlideshow: React.FC<Props> = ({ imagenes, intervaloMs = 5500, children, className = '' }) => {
  const [actual, setActual] = useState(0);
  const [anterior, setAnterior] = useState<number | null>(null);
  const reducido = usePrefersReducedMotion();
  const limpiar = useRef<number>();

  // La foto nueva aparece (fundido) ENCIMA de la anterior, que se queda opaca debajo: así no hay parpadeo oscuro a mitad de camino.
  const ir = useCallback(
    (destino: number) => {
      if (destino === actual) return;
      setAnterior(actual);
      setActual(destino);
      window.clearTimeout(limpiar.current);
      limpiar.current = window.setTimeout(() => setAnterior(null), FUNDIDO_MS + 100);
    },
    [actual]
  );

  useEffect(() => {
    if (imagenes.length < 2 || reducido) return;
    const id = setInterval(() => ir((actual + 1) % imagenes.length), intervaloMs);
    return () => clearInterval(id);
  }, [imagenes.length, intervaloMs, reducido, actual, ir]);

  useEffect(() => () => window.clearTimeout(limpiar.current), []);

  return (
    <div className={`relative overflow-hidden bg-gradient-to-br from-primary to-[#020a07] text-white ${className}`}>
      {imagenes.map((src, i) => {
        const esActual = i === actual;
        const esAnterior = i === anterior;
        return (
          <img
            key={src}
            src={src}
            alt=""
            aria-hidden="true"
            className={`absolute inset-0 h-full w-full object-cover ${esActual ? 'z-20 scale-105 opacity-100' : esAnterior ? 'z-10 scale-105 opacity-100' : 'z-0 scale-100 opacity-0'}`}
            style={esActual && !reducido ? { transition: `opacity ${FUNDIDO_MS}ms ease-in-out, transform 6000ms ease-out` } : undefined}
          />
        );
      })}
      <div className="absolute inset-0 z-[25] bg-gradient-to-t from-black/75 via-black/20 to-black/40" />

      <div className="relative z-30 flex h-full flex-col justify-between p-10">
        <div>{children}</div>
        {imagenes.length > 1 && (
          <div className="flex gap-2" role="tablist" aria-label="Imágenes">
            {imagenes.map((_, i) => (
              <BotonLibre
                key={i}
                type="button"
                onClick={() => ir(i)}
                aria-label={`Imagen ${i + 1}`}
                className={`h-1.5 rounded-full transition-all ${i === actual ? 'w-8 bg-white' : 'w-3 bg-white/40 hover:bg-white/70'}`}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { usePrefersReducedMotion } from '../../../hooks/usePrefersReducedMotion';

interface Props {
  /** Videos que se reproducen uno tras otro (p. ej. ["/videos/campo.mp4", "/videos/campo2.mp4"]) */
  sources: string[];
  /** Imagen que se ve mientras carga el primer video */
  poster?: string;
  className?: string;
  /** Se llama una vez cuando el primer video ya puede verse (o si no hay forma de cargarlo) */
  onListo?: () => void;
}

/** Segundos antes del final en que empieza el fundido hacia el siguiente video */
const FUNDIDO_S = 1.2;

/**
 * Video de fondo a pantalla completa. Con varios videos los va pasando con un fundido suave.
 * Solo se mantienen cargados el actual y el siguiente (ahorra memoria y datos).
 * Si un video falla, salta al siguiente; si todos fallan, muestra un fondo verde liso.
 * Con "reducir movimiento" solo se ve la imagen fija.
 */
export const VideoBackground: React.FC<Props> = ({ sources, poster, className = '', onListo }) => {
  const reducido = usePrefersReducedMotion();
  const [actual, setActual] = useState(0);
  const [anterior, setAnterior] = useState<number | null>(null);
  const [fallidos, setFallidos] = useState<number[]>([]);
  const refs = useRef<Record<number, HTMLVideoElement | null>>({});
  const avanzando = useRef(false);

  const avisado = useRef(false);
  const avisar = useCallback(() => {
    if (avisado.current) return;
    avisado.current = true;
    onListo?.();
  }, [onListo]);

  const n = sources.length;
  const sigDe = useCallback(
    (i: number) => {
      for (let paso = 1; paso <= n; paso++) {
        const c = (i + paso) % n;
        if (!fallidos.includes(c)) return c;
      }
      return i;
    },
    [n, fallidos]
  );
  const siguiente = sigDe(actual);
  const todosFallaron = fallidos.length >= n;

  const avanzar = useCallback(() => {
    if (avanzando.current || siguiente === actual) return;
    avanzando.current = true;
    setAnterior(actual);
    setActual(siguiente);
    const v = refs.current[siguiente];
    if (v) {
      v.currentTime = 0;
      v.play().catch(() => undefined);
    }
    window.setTimeout(() => {
      setAnterior(null);
      avanzando.current = false;
    }, FUNDIDO_S * 1000 + 300);
  }, [actual, siguiente]);

  // Con "reducir movimiento" no se reproduce nada
  useEffect(() => {
    Object.values(refs.current).forEach((v) => {
      if (!v) return;
      if (reducido) v.pause();
    });
    if (!reducido) refs.current[actual]?.play().catch(() => undefined);
  }, [reducido, actual]);

  useEffect(() => {
    if (todosFallaron || reducido) avisar();
  }, [todosFallaron, reducido, avisar]);

  if (todosFallaron) return <div className={`absolute inset-0 bg-gradient-to-br from-primary via-[#052a1c] to-[#020a07] ${className}`} />;

  const visibles = Array.from(new Set([anterior, actual, siguiente].filter((i): i is number => i !== null)));

  return (
    <div className={`absolute inset-0 overflow-hidden bg-[#020a07] ${className}`} aria-hidden="true">
      {visibles.map((i) => (
        <video
          key={sources[i]}
          ref={(el) => {
            refs.current[i] = el;
          }}
          src={sources[i]}
          className="absolute inset-0 h-full w-full transform-gpu object-cover transition-opacity ease-in-out"
          style={{ opacity: i === actual ? 1 : 0, transitionDuration: `${FUNDIDO_S * 1000}ms` }}
          autoPlay={i === actual && !reducido}
          muted
          loop={n === 1}
          playsInline
          disablePictureInPicture
          disableRemotePlayback
          preload="auto"
          poster={i === 0 ? poster : undefined}
          onLoadedData={() => i === actual && avisar()}
          onTimeUpdate={(e) => {
            const v = e.currentTarget;
            if (n > 1 && i === actual && v.duration && v.duration - v.currentTime <= FUNDIDO_S) avanzar();
          }}
          onEnded={() => i === actual && n > 1 && avanzar()}
          onError={() => {
            setFallidos((f) => (f.includes(i) ? f : [...f, i]));
            if (i === actual && n > 1) avanzar();
          }}
        />
      ))}
    </div>
  );
};

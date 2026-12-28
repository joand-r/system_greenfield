import React, { useRef, useState } from 'react';
import { IconType } from 'react-icons';
import { Skeleton } from '../ui/Skeleton';

interface Props {
  src?: string | null;
  alt: string;
  icono: IconType;
  className?: string;
  oscuro?: boolean;
}

export const ImagenConSkeleton: React.FC<Props> = ({ src, alt, icono: Icono, className = '', oscuro = false }) => {
  const [estado, setEstado] = useState<'cargando' | 'ok' | 'error'>(src ? 'cargando' : 'error');
  const [rellenar, setRellenar] = useState(true);
  const caja = useRef<HTMLDivElement>(null);

  const alCargar = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const { naturalWidth: w, naturalHeight: h } = e.currentTarget;
    const c = caja.current;
    if (w && h && c && c.clientWidth && c.clientHeight) {
      const relacion = w / h / (c.clientWidth / c.clientHeight);
      setRellenar(relacion > 0.7 && relacion < 1.4);
    }
    setEstado('ok');
  };

  return (
    <div
      ref={caja}
      className={`relative overflow-hidden ${oscuro ? 'bg-[#0b3a28] dark:bg-white/5' : 'bg-primary/[0.07] dark:bg-white/5'} ${className}`}
    >
      {estado === 'cargando' && (
        <Skeleton tono={oscuro ? 'oscuro' : 'auto'} className="absolute inset-0 h-full w-full !rounded-none" />
      )}
      {estado === 'error' && (
        <div
          className={`absolute inset-0 flex items-center justify-center bg-gradient-to-br ${oscuro ? 'from-white/10 to-white/[0.02]' : 'from-primary/15 to-primary/[0.03]'} dark:from-white/10 dark:to-white/[0.02]`}
        >
          <Icono className={`h-10 w-10 ${oscuro ? 'text-white/30' : 'text-primary/40 dark:text-white/30'}`} />
        </div>
      )}
      {src && estado !== 'error' && (
        <>
          {!rellenar && (
            <img
              src={src}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 h-full w-full scale-125 object-cover blur-2xl brightness-75 saturate-125"
            />
          )}
          <img
            src={src}
            alt={alt}
            loading="lazy"
            onLoad={alCargar}
            onError={() => setEstado('error')}
            className={`relative h-full w-full transition-opacity duration-500 ${rellenar ? 'object-cover' : 'object-contain'} ${estado === 'ok' ? 'opacity-100' : 'opacity-0'}`}
          />
        </>
      )}
    </div>
  );
};

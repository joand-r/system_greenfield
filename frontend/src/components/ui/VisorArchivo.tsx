import React, { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { VscChevronLeft, VscChevronRight, VscClose, VscZoomIn, VscZoomOut } from 'react-icons/vsc';
import { esPdfUrl } from '../../utils/archivo';
import { SkeletonTimeline } from './Skeleton';
import { BotonIcono } from './Boton';

export interface ArchivoVisor {
  url: string;
  titulo?: string;
}

interface VisorProps {
  archivos: ArchivoVisor[];
  /** Posición del archivo que se abre primero */
  inicial?: number;
  onClose: () => void;
}

/** PDF dentro de la página: se descarga a la memoria del navegador y se muestra sin salir del sistema */
const VistaPdf: React.FC<{ url: string; titulo: string }> = ({ url, titulo }) => {
  const [src, setSrc] = useState<string | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let activo = true;
    let creada: string | null = null;
    setSrc(null);
    setError(false);
    if (url.startsWith('data:') || url.startsWith('blob:')) {
      setSrc(url);
      return;
    }
    fetch(url)
      .then((r) => (r.ok ? r.blob() : Promise.reject(new Error('No se pudo abrir'))))
      .then((b) => {
        if (!activo) return;
        creada = URL.createObjectURL(new Blob([b], { type: 'application/pdf' }));
        setSrc(creada);
      })
      .catch(() => activo && setError(true));
    return () => {
      activo = false;
      if (creada) URL.revokeObjectURL(creada);
    };
  }, [url]);

  if (error) return <p className="p-8 text-center text-sm font-semibold text-white">No se pudo abrir el documento.</p>;
  if (!src) {
    return (
      <div className="w-full max-w-md rounded-2xl bg-white p-6 dark:bg-gray-dark">
        <SkeletonTimeline items={3} />
      </div>
    );
  }
  return <iframe src={src} title={titulo} className="h-full w-full rounded-2xl border-0 bg-white" />;
};

/**
 * Visor de fotos y PDF dentro del sistema (sin abrir enlaces de la nube).
 * Con varios archivos se navega con las flechas del teclado o los botones; Esc cierra.
 */
export const VisorArchivo: React.FC<VisorProps> = ({ archivos, inicial = 0, onClose }) => {
  const [i, setI] = useState(Math.min(Math.max(inicial, 0), Math.max(archivos.length - 1, 0)));
  const [ampliada, setAmpliada] = useState(false);
  const total = archivos.length;
  const actual = archivos[i];

  const ir = useCallback(
    (d: number) => {
      setAmpliada(false);
      setI((x) => (x + d + total) % total);
    },
    [total],
  );

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowLeft' && total > 1) ir(-1);
      else if (e.key === 'ArrowRight' && total > 1) ir(1);
    };
    document.addEventListener('keydown', tecla);
    return () => document.removeEventListener('keydown', tecla);
  }, [onClose, ir, total]);

  if (!actual) return null;
  const pdf = esPdfUrl(actual.url);
  const titulo = actual.titulo || (pdf ? 'Documento' : 'Imagen');

  // En el <body> y sin que los clics lleguen a lo que esté debajo (filas de tabla, tarjetas...)
  return createPortal(
    <div
      className="fixed inset-0 z-[999999] flex flex-col bg-black/85 font-fruitela backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={titulo}
      onMouseDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
    >
      <div className="flex items-center gap-2 px-3 py-2.5 text-white sm:px-5">
        <p className="min-w-0 flex-1 truncate text-sm font-bold">
          {titulo}
          {total > 1 && <span className="ml-2 text-xs font-semibold text-white/70">{i + 1} / {total}</span>}
        </p>
        {!pdf && (
          <BotonIcono type="button" tono="claro" etiqueta={ampliada ? 'Reducir' : 'Ampliar'} onClick={() => setAmpliada((v) => !v)}>
            {ampliada ? <VscZoomOut className="h-5 w-5" /> : <VscZoomIn className="h-5 w-5" />}
          </BotonIcono>
        )}
        <BotonIcono type="button" tono="claro" etiqueta="Cerrar" onClick={onClose}>
          <VscClose className="h-6 w-6" />
        </BotonIcono>
      </div>

      <div className="relative flex min-h-0 flex-1 items-center justify-center px-3 pb-4 sm:px-14" onClick={onClose}>
        {total > 1 && (
          <BotonIcono type="button" tono="claro" redondo etiqueta="Anterior" className="absolute left-2 top-1/2 z-10 -translate-y-1/2 bg-black/40 sm:left-3" onClick={(e) => { e.stopPropagation(); ir(-1); }}>
            <VscChevronLeft className="h-6 w-6" />
          </BotonIcono>
        )}
        {pdf ? (
          <div className="h-full w-full max-w-5xl" onClick={(e) => e.stopPropagation()}>
            <VistaPdf url={actual.url} titulo={titulo} />
          </div>
        ) : (
          <div className={`flex max-h-full max-w-full ${ampliada ? 'h-full w-full overflow-auto' : 'items-center justify-center'}`}>
            <img
              key={actual.url}
              src={actual.url}
              alt={titulo}
              draggable={false}
              onClick={(e) => { e.stopPropagation(); setAmpliada((v) => !v); }}
              className={`select-none rounded-2xl shadow-2xl ${ampliada ? 'm-auto max-h-none max-w-none cursor-zoom-out' : 'max-h-full max-w-full cursor-zoom-in object-contain'}`}
            />
          </div>
        )}
        {total > 1 && (
          <BotonIcono type="button" tono="claro" redondo etiqueta="Siguiente" className="absolute right-2 top-1/2 z-10 -translate-y-1/2 bg-black/40 sm:right-3" onClick={(e) => { e.stopPropagation(); ir(1); }}>
            <VscChevronRight className="h-6 w-6" />
          </BotonIcono>
        )}
      </div>
    </div>,
    document.body,
  );
};

interface AmpliableProps {
  src: string;
  alt: string;
  /** Clases de la imagen */
  className?: string;
  /** Clases del botón que la envuelve */
  claseBoton?: string;
  titulo?: string;
}

/** Foto que al tocarla se ve grande dentro del sistema (no abre el enlace de la nube) */
export const ImagenAmpliable: React.FC<AmpliableProps> = ({ src, alt, className = 'h-full w-full object-cover', claseBoton = 'block', titulo }) => {
  const [abierta, setAbierta] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={(e) => { e.stopPropagation(); setAbierta(true); }}
        className={`${claseBoton} cursor-zoom-in`}
        aria-label={`Ver ${alt || 'imagen'} en grande`}
      >
        <img src={src} alt={alt} loading="lazy" className={className} />
      </button>
      {abierta && <VisorArchivo archivos={[{ url: src, titulo: titulo || alt }]} onClose={() => setAbierta(false)} />}
    </>
  );
};

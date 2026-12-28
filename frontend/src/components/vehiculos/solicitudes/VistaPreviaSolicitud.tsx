import React, { useEffect, useRef, useState } from 'react';
import { VscCloudDownload, VscFilePdf, VscLinkExternal } from 'react-icons/vsc';
import { ModalBase } from '../../ui/ModalBase';
import { nombreSolicitudPdf, solicitudPdfBlob } from './solicitudPdf';
import type { SolicitudMantenimiento } from './types';
import { Boton } from '../../ui/Boton';

interface Props {
  s: SolicitudMantenimiento;
  isOpen: boolean;
  onClose: () => void;
}

export const VistaPreviaSolicitud: React.FC<Props> = ({ s, isOpen, onClose }) => {
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');
  const marco = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    let vivo = true;
    let objeto = '';
    setUrl('');
    setError('');
    solicitudPdfBlob(s)
      .then((b) => {
        if (!vivo) return;
        objeto = URL.createObjectURL(b);
        setUrl(objeto);
      })
      .catch(() => vivo && setError('No se pudo generar el PDF. Intenta de nuevo.'));
    return () => {
      vivo = false;
      if (objeto) URL.revokeObjectURL(objeto);
    };
  }, [isOpen, s.id, s.estado, s.fecha_agenda]);

  const imprimir = () => {
    try {
      marco.current?.contentWindow?.focus();
      marco.current?.contentWindow?.print();
    } catch {
      window.open(url, '_blank', 'noopener');
    }
  };

  return (
    <ModalBase
      isOpen={isOpen}
      ancho="xl"
      icono={VscFilePdf}
      titulo="Vista previa de la hoja"
      subtitulo={`${s.codigo} · ${s.placa} · ${s.comercial}`}
      onClose={onClose}
      pie={
        <>
          <Boton variante="secondary" type="button" onClick={onClose}>
            Cerrar
          </Boton>
          <a
            href={url || undefined}
            download={nombreSolicitudPdf(s)}
            aria-disabled={!url}
            className={`btn btn-md btn-secondary ${url ? '' : 'pointer-events-none opacity-50'}`}
          >
            <VscCloudDownload className="h-4 w-4" />
            Descargar
          </a>
          <Boton variante="primary" type="button" onClick={imprimir} disabled={!url}>
            Imprimir
          </Boton>
        </>
      }
    >
      <p className="text-body-color dark:text-body-color-dark">
        Imprime la hoja, consigue la firma de aprobación y luego súbela escaneada o fotografiada en “Validar y agendar”.
      </p>
      {error ? (
        <p className="py-10 text-center font-semibold text-red-600 dark:text-red-400">{error}</p>
      ) : !url ? (
        <div className="h-[60vh] animate-pulse rounded-2xl bg-gray-200 dark:bg-white/10" />
      ) : (
        <>
          <iframe
            ref={marco}
            src={url}
            title="Hoja de solicitud de mantenimiento"
            className="h-[60vh] w-full rounded-2xl border border-stroke bg-white dark:border-stroke-dark"
          />
          <a
            href={url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 font-bold text-primary hover:underline dark:text-white"
          >
            <VscLinkExternal className="h-3.5 w-3.5" />
            Abrir en otra pestaña (si tu celular no la muestra aquí)
          </a>
        </>
      )}
    </ModalBase>
  );
};

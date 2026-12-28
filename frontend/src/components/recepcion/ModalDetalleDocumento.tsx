import React, { useEffect, useState } from 'react';
import { VscFilePdf, VscMail } from 'react-icons/vsc';
import { ModalBase } from '../ui/ModalBase';
import { Boton } from '../ui/Boton';
import { Dato } from '../propiedades/comunes';
import { MiniaturaArchivo } from '../vehiculos/MiniaturaArchivo';
import { fechaDMA } from '../reportes/modelo';
import { SkeletonTimeline } from '../ui/Skeleton';
import { comoErrorApp } from '../../utils/errores';
import {
  contraparte,
  documentoService,
  type ArchivoDocumento,
  type Documento,
} from '../../services/recepcion/documento.service';

interface Props {
  documento: Documento;
  onClose: () => void;
}

export const ModalDetalleDocumento: React.FC<Props> = ({ documento: d, onClose }) => {
  const enviado = d.direccion === 'enviado';
  const [archivos, setArchivos] = useState<ArchivoDocumento[] | null>(d.archivos ? null : []);
  const [fallo, setFallo] = useState<string | null>(null);

  useEffect(() => {
    if (!d.archivos) return;
    let activo = true;
    documentoService
      .archivosDe(d.id)
      .then((lista) => activo && setArchivos(lista))
      .catch((causa) => activo && setFallo(comoErrorApp(causa).message || 'No se pudieron cargar los archivos'));
    return () => {
      activo = false;
    };
  }, [d.id, d.archivos]);

  const fotos = (archivos ?? []).filter((a) => !a.pdf).map((a) => a.url);

  return (
    <ModalBase
      isOpen
      titulo={enviado ? 'Documento enviado' : 'Documento recibido'}
      subtitulo={`${fechaDMA(d.fecha)} · ${d.hora}`}
      icono={VscMail}
      ancho="lg"
      onClose={onClose}
      pie={
        <Boton type="button" variante="secondary" onClick={onClose}>
          Cerrar
        </Boton>
      }
    >
      <div className="grid gap-3 sm:grid-cols-2">
        {enviado ? (
          <>
            <Dato etiqueta="Ubicación de envío">{d.ubicacion || '—'}</Dato>
            <Dato etiqueta="Dirigido a">{contraparte(d) || '—'}</Dato>
          </>
        ) : (
          <>
            <div className="sm:col-span-2">
              <Dato etiqueta="Enviado por">{contraparte(d) || '—'}</Dato>
            </div>
            <Dato etiqueta="Recibido por">{d.recibidoPor || '—'}</Dato>
            <Dato etiqueta="Dirigido a">{d.dirigidoA || '—'}</Dato>
          </>
        )}
        {d.registradoPor && (
          <div className="sm:col-span-2">
            <Dato etiqueta="Registrado por">{d.registradoPor}</Dato>
          </div>
        )}
      </div>

      <div className="space-y-2">
        <p className="text-[10px] font-bold uppercase tracking-wider text-body-color dark:text-gray-300">Archivos</p>
        {fallo ? (
          <p className="text-red-600 dark:text-red-400">{fallo}</p>
        ) : archivos === null ? (
          <SkeletonTimeline items={1} />
        ) : archivos.length === 0 ? (
          <p className="text-body-color dark:text-body-color-dark">Sin archivos.</p>
        ) : (
          <div className="flex flex-wrap gap-2.5">
            {archivos.map((a, i) =>
              a.pdf ? (
                <a
                  key={a.url}
                  href={a.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Abrir el PDF"
                  className="flex h-24 w-24 flex-col items-center justify-center gap-1 rounded-xl border border-stroke bg-red-50 text-red-600 dark:border-stroke-dark dark:bg-red-950/30 dark:text-red-400"
                >
                  <VscFilePdf className="h-8 w-8" />
                  <span className="text-[10px] font-bold">PDF</span>
                </a>
              ) : (
                <MiniaturaArchivo key={a.url} url={a.url} alt={`Archivo ${i + 1}`} grupo={fotos} />
              ),
            )}
          </div>
        )}
      </div>
    </ModalBase>
  );
};

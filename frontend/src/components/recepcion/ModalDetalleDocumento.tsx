import React from 'react';
import { VscMail } from 'react-icons/vsc';
import { ModalBase } from '../ui/ModalBase';
import { Boton } from '../ui/Boton';
import { Dato } from '../propiedades/comunes';
import { MiniaturaArchivo } from '../vehiculos/MiniaturaArchivo';
import { fechaDMA } from '../reportes/modelo';
import { contraparte, type Documento } from '../../services/recepcion/documento.service';

interface Props {
  documento: Documento;
  onClose: () => void;
}

export const ModalDetalleDocumento: React.FC<Props> = ({ documento: d, onClose }) => {
  const enviado = d.direccion === 'enviado';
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
        {d.adjuntos.length === 0 ? (
          <p className="text-body-color dark:text-body-color-dark">Sin archivos.</p>
        ) : (
          <div className="flex flex-wrap gap-2.5">
            {d.adjuntos.map((url, i) => (
              <MiniaturaArchivo key={url} url={url} alt={`Archivo ${i + 1}`} grupo={d.adjuntos} />
            ))}
          </div>
        )}
      </div>
    </ModalBase>
  );
};

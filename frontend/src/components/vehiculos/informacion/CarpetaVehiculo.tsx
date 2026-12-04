import React from 'react';
import GlassFolder from '../../ui/glass-folder-cards';
import { tamanoLegible } from './types';
import type { DocumentoResumen, VehiculoInfo } from './types';

interface Props {
  vehiculo: VehiculoInfo;
  oscuro: boolean;
  /** Retraso de la entrada, para escalonar una fila de carpetas */
  retraso?: number;
  onVerDocumento: (d: DocumentoResumen, vehiculo: VehiculoInfo) => void;
  /** Abre la ficha del vehículo; con `subir` abre directo el formulario de subida */
  onAbrirFicha: (vehiculoId: string, subir?: boolean) => void;
}

/** Título de la carpeta: la placa; si el vehículo no la tiene registrada, su nombre o código */
export const nombreCarpeta = (v: VehiculoInfo): string => (v.placa || '').trim() || (v.nombre || '').trim() || v.codigo || 'Sin placa';

/** La carpeta de un vehículo: su foto al fondo y sus documentos adentro, el más nuevo adelante */
export const CarpetaVehiculo: React.FC<Props> = ({ vehiculo: v, oscuro, retraso = 0, onVerDocumento, onAbrirFicha }) => {
  const docs = v.documentos || [];
  const total = v.docs_total || docs.length;
  // El componente lee la lista una sola vez: al cambiar los documentos se vuelve a montar
  const llave = `${v.id}-${docs.map((d) => d.id).join('.')}`;

  return (
    <GlassFolder
      key={llave}
      label={nombreCarpeta(v)}
      meta={total === 0 ? 'Sin documentos' : `${total} ${total === 1 ? 'documento' : 'documentos'}`}
      tone={oscuro ? 'dark' : 'light'}
      image={v.imagen || undefined}
      art="none"
      action="more"
      width={300}
      appearDelay={retraso}
      files={docs.map((d) => ({ name: d.nombre, meta: `PDF · ${tamanoLegible(d.tamano_bytes)}` }))}
      onFileSelect={(_, i) => onVerDocumento(docs[i], v)}
      menu={[
        { label: 'Ver y administrar', onSelect: () => onAbrirFicha(String(v.id)) },
        { label: 'Subir documento', onSelect: () => onAbrirFicha(String(v.id), true) },
      ]}
    />
  );
};

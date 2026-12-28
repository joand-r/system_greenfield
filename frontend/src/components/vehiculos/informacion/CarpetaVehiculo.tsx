import React from 'react';
import GlassFolder from '../../ui/glass-folder-cards';
import { tamanoLegible } from './types';
import type { DocumentoResumen, VehiculoInfo } from './types';

interface Props {
  vehiculo: VehiculoInfo;
  oscuro: boolean;
  retraso?: number;
  onVerDocumento: (d: DocumentoResumen, vehiculo: VehiculoInfo) => void;
  onAbrirFicha: (vehiculoId: string, subir?: boolean) => void;
}

export const nombreCarpeta = (v: VehiculoInfo): string =>
  (v.placa || '').trim() || (v.nombre || '').trim() || v.codigo || 'Sin placa';

export const CarpetaVehiculo: React.FC<Props> = ({
  vehiculo: v,
  oscuro,
  retraso = 0,
  onVerDocumento,
  onAbrirFicha,
}) => {
  const docs = v.documentos || [];
  const total = v.docs_total || docs.length;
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

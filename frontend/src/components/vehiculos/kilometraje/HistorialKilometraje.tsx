import React from 'react';
import { VscCheck, VscDiscard, VscTrash } from 'react-icons/vsc';
import { LiaGasPumpSolid } from 'react-icons/lia';
import { BotonFila, EstadoPill, TablaDatos, type TonoFila } from '../../ui/TablaDatos';
import { fechaCorta } from '../../recepcion/fechas';
import type { AccionRevision, EstadoLectura, LecturaVehiculo } from '../../../services/vehiculos/kilometraje.service';
import { ETIQUETA_MOTIVO, PUEDE_APROBARSE, km } from './textos';

const ESTADO: Record<EstadoLectura, { tono: TonoFila; texto: string }> = {
  VALIDA: { tono: 'ok', texto: 'Válida' },
  REVISAR: { tono: 'aviso', texto: 'Por revisar' },
  DESCARTADA: { tono: 'neutro', texto: 'Descartada' },
};

interface Props {
  lecturas: LecturaVehiculo[];
  cargando: boolean;
  puedeRevisar: boolean;
  trabajando: number | null;
  onRevisar: (lectura: LecturaVehiculo, accion: AccionRevision) => void;
}

export const HistorialKilometraje: React.FC<Props> = ({ lecturas, cargando, puedeRevisar, trabajando, onRevisar }) => (
  <TablaDatos
    filas={lecturas}
    cargando={cargando}
    compacta
    porPagina={15}
    clave={(l) => l.id}
    busqueda={(l) => `${l.fecha} ${l.responsable ?? ''} ${l.km ?? ''}`}
    placeholder="Buscar por fecha, km o responsable..."
    iconoVacio={LiaGasPumpSolid}
    vacio="Esta camioneta todavía no tiene cargas de combustible en la hoja."
    nombre="cargas"
    colorFila={(l) => ESTADO[l.estado].tono}
    claseFila={(l) => (l.estado === 'DESCARTADA' ? 'opacity-60' : '')}
    columnas={[
      { titulo: 'Fecha', render: (l) => fechaCorta(l.fecha) },
      { titulo: 'Km', derecha: true, render: (l) => <span className="font-bold">{km(l.km)}</span> },
      {
        titulo: 'Recorrido',
        derecha: true,
        ocultarMovil: true,
        render: (l) => (l.recorridos == null ? '—' : `+${l.recorridos.toLocaleString('es-BO')} km`),
      },
      { titulo: 'Responsable', ocultarMovil: true, render: (l) => l.responsable ?? '—' },
      {
        titulo: 'Estado',
        render: (l) => (
          <div className="flex flex-wrap items-center gap-1.5">
            <EstadoPill tono={ESTADO[l.estado].tono}>
              {l.estado === 'REVISAR' && l.motivo ? ETIQUETA_MOTIVO[l.motivo] : ESTADO[l.estado].texto}
            </EstadoPill>
            {l.revision === 'APROBADA' && <EstadoPill tono="info">Aprobada</EstadoPill>}
          </div>
        ),
      },
    ]}
    acciones={
      puedeRevisar
        ? (l) => (
            <>
              {l.estado === 'REVISAR' && l.motivo && PUEDE_APROBARSE.includes(l.motivo) && (
                <BotonFila
                  icono={VscCheck}
                  titulo="Aprobar esta lectura"
                  tono="ok"
                  cargando={trabajando === l.id}
                  onClick={() => onRevisar(l, 'APROBAR')}
                />
              )}
              {l.estado !== 'DESCARTADA' && (
                <BotonFila
                  icono={VscTrash}
                  titulo="Descartar esta lectura"
                  tono="peligro"
                  cargando={trabajando === l.id}
                  onClick={() => onRevisar(l, 'DESCARTAR')}
                />
              )}
              {(l.revision || l.estado === 'DESCARTADA') && (
                <BotonFila
                  icono={VscDiscard}
                  titulo="Volver a evaluar"
                  tono="neutro"
                  cargando={trabajando === l.id}
                  onClick={() => onRevisar(l, 'RESTAURAR')}
                />
              )}
            </>
          )
        : undefined
    }
  />
);

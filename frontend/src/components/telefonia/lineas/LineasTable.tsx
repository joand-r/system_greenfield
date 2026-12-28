import React from 'react';
import { Linea, getNombreEstadoLinea } from '@/services/telefonia/linea.service';
import { TablaDatos, BotonFila, EstadoPill } from '@/components/ui/TablaDatos';
import { tonoEstadoLinea } from '@/utils/tonosEstado';
import { VscEye, VscArrowSwap, VscListFlat, VscDeviceMobile, VscHistory, VscError } from 'react-icons/vsc';
import { BotonEditar } from '../../ui/TablaDatos';

interface LineasTableProps {
  lineas: Linea[];
  onDetalle: (linea: Linea) => void;
  onTransferir?: (linea: Linea) => void;
  onCambiarPlan?: (linea: Linea) => void;
  onCambiarEquipo?: (linea: Linea) => void;
  onHistorial: (linea: Linea) => void;
  onEdicion?: (linea: Linea) => void;
  onBaja?: (linea: Linea) => void;
}

export const LineasTable: React.FC<LineasTableProps> = ({
  lineas,
  onDetalle,
  onTransferir,
  onCambiarPlan,
  onCambiarEquipo,
  onHistorial,
  onEdicion,
  onBaja,
}) => (
  <TablaDatos
    filas={lineas}
    clave={(l) => l.id}
    nombre="líneas"
    iconoVacio={VscDeviceMobile}
    vacio="No se encontraron líneas telefónicas con los filtros seleccionados."
    colorFila={(l) => tonoEstadoLinea(l.estado)}
    columnas={[
      { titulo: 'Número', render: (l) => <span className="font-mono text-sm font-bold">{l.numero}</span> },
      {
        titulo: 'Personal Asignado',
        render: (l) =>
          l.personal_nombre ? (
            <div>
              <p className="text-sm font-bold">{l.personal_nombre}</p>
              <p className="mt-0.5 text-[10px] text-gray-500 dark:text-gray-400">
                {l.personal_cargo} • {l.personal_departamento}
              </p>
            </div>
          ) : (
            <span className="italic text-gray-500 dark:text-gray-500">Disponible en Stock</span>
          ),
      },
      {
        titulo: 'Telefonía',
        render: (l) => (
          <span className="inline-flex items-center rounded-lg bg-primary/10 px-2.5 py-1 text-xs font-bold text-primary dark:text-white">
            {l.telefonia_nombre || 'N/A'}
          </span>
        ),
      },
      {
        titulo: 'Plan (Tarifa Mensual)',
        render: (l) => (
          <>
            <p className="font-semibold">{l.plan_nombre || 'N/A'}</p>
            <p className="mt-0.5 font-mono text-xs font-bold text-emerald-600 dark:text-emerald-400">
              Bs. {parseFloat(String(l.plan_costo || 0)).toFixed(2)}/mes
            </p>
          </>
        ),
      },
      {
        titulo: 'Equipo Celular',
        render: (l) =>
          l.celular_codigo ? (
            <div className="flex flex-col items-end md:items-start">
              <span className="flex items-center gap-1.5 text-xs font-bold">
                <span className="rounded bg-primary/10 px-1.5 py-0.5 font-mono text-[10px] font-bold text-primary dark:text-white">
                  {l.celular_codigo}
                </span>
                {l.celular_modelo || l.celular_nombre}
              </span>
              {(l.celular_imei_asignado || l.celular_imei_1) && (
                <span className="mt-0.5 font-mono text-[10px] text-gray-500 dark:text-gray-400">
                  IMEI{l.celular_imei_2 && l.sim_slot ? ` (SIM ${l.sim_slot})` : ''}:{' '}
                  {l.celular_imei_asignado || l.celular_imei_1}
                </span>
              )}
            </div>
          ) : (
            <span className="text-xs italic text-gray-500 dark:text-gray-500">Solo Chip</span>
          ),
      },
      {
        titulo: 'Estado',
        render: (l) => <EstadoPill tono={tonoEstadoLinea(l.estado)}>{getNombreEstadoLinea(l.estado)}</EstadoPill>,
      },
    ]}
    acciones={(l) => (
      <>
        <BotonFila icono={VscEye} titulo="Ver Detalle" tono="info" onClick={() => onDetalle(l)} />
        {l.estado !== 'BAJA' && onTransferir && (
          <BotonFila
            icono={VscArrowSwap}
            titulo="Transferir / Reasignar a otro personal"
            tono="info"
            onClick={() => onTransferir(l)}
          />
        )}
        {l.estado !== 'BAJA' && onCambiarPlan && (
          <BotonFila
            icono={VscListFlat}
            titulo="Cambiar Plan de Telefonía"
            tono="ok"
            onClick={() => onCambiarPlan(l)}
          />
        )}
        {l.estado !== 'BAJA' && onCambiarEquipo && (
          <BotonFila
            icono={VscDeviceMobile}
            titulo="Cambiar / Reemplazar Equipo Celular"
            tono="info"
            onClick={() => onCambiarEquipo(l)}
          />
        )}
        <BotonFila
          icono={VscHistory}
          titulo="Historial de Movimientos y Cambios de Equipo"
          tono="neutro"
          onClick={() => onHistorial(l)}
        />
        {l.estado !== 'BAJA' && onEdicion && <BotonEditar titulo="Editar" onClick={() => onEdicion(l)} />}
        {l.estado !== 'BAJA' && onBaja && (
          <BotonFila icono={VscError} titulo="Dar de Baja" tono="peligro" onClick={() => onBaja(l)} />
        )}
      </>
    )}
  />
);

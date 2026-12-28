import React from 'react';
import { VscInfo } from 'react-icons/vsc';
import { TIPO_DANIO, getTipoActividad } from '../tipos';
import { formatFechaHoraTexto } from '../../../utils/fecha';
import type { TipoActividad, VehiculoControl } from '../types';

export interface ResumenDatos {
  tipo: TipoActividad;
  vehiculo: VehiculoControl;
  comercial?: string;
  comercialNuevo?: string;
  kilometraje: number;
  motivo?: string;
  fechaInicio?: string;
  horaInicio?: string;
  fechaFin?: string;
  horaFin?: string;
  taller?: string;
  trabajos?: string[];
  observacion?: string;
  detalleRevision?: string;
  accesoriosTiene?: number;
  accesoriosFaltan?: string[];
  fotos: number;
  lugar?: string;
  conductor?: string;
  licencia?: string;
  danio?: { tipo?: 'PUBLICO' | 'PRIVADO' | 'AMBOS'; descripcion?: string; terceros: number };
}

const Dato: React.FC<{ etiqueta: string; valor?: React.ReactNode }> = ({ etiqueta, valor }) => (
  <div>
    <p className="text-[10px] font-bold uppercase text-gray-500">{etiqueta}</p>
    <p className="mt-0.5 text-sm font-semibold text-black dark:text-white">{valor || '—'}</p>
  </div>
);

export const ResumenActividad: React.FC<{ d: ResumenDatos }> = ({ d }) => {
  const tipo = getTipoActividad(d.tipo);
  return (
    <div className="space-y-5">
      <div>
        <h3 className="text-lg font-bold text-black dark:text-white">Confirma la actividad</h3>
        <p className="mt-1 text-xs text-body-color dark:text-body-color-dark">
          Revisa que todo esté correcto antes de registrar.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-5 rounded-2xl border border-stroke bg-white p-5 dark:border-stroke-dark dark:bg-dark sm:grid-cols-3">
        <Dato
          etiqueta="Actividad"
          valor={<span className={`rounded-md px-2 py-0.5 text-xs font-bold ${tipo.clase}`}>{tipo.label}</span>}
        />
        <Dato etiqueta="Vehículo" valor={`${d.vehiculo.placa} · ${d.vehiculo.nombre}`} />
        <Dato etiqueta="Kilometraje" valor={`${d.kilometraje.toLocaleString('es-BO')} km`} />
        <Dato etiqueta={d.tipo === 'TRASPASO' ? 'Comercial actual' : 'Comercial'} valor={d.comercial} />
        {d.tipo === 'TRASPASO' && <Dato etiqueta="Comercial nuevo" valor={d.comercialNuevo} />}
        <Dato
          etiqueta={d.tipo === 'SINIESTRO' ? 'Fecha y hora' : 'Inicio'}
          valor={formatFechaHoraTexto(d.fechaInicio, d.horaInicio)}
        />
        {d.tipo !== 'REVISION' && d.tipo !== 'SINIESTRO' && (
          <Dato
            etiqueta="Fin"
            valor={d.fechaFin ? formatFechaHoraTexto(d.fechaFin, d.horaFin) : 'Abierto: se cierra al devolver'}
          />
        )}
        {d.tipo === 'MANTENIMIENTO' && <Dato etiqueta="Taller" valor={d.taller} />}
        {d.tipo === 'MANTENIMIENTO' && <Dato etiqueta="Trabajos" valor={d.trabajos?.join(', ')} />}
        {d.tipo === 'MANTENIMIENTO' ? (
          <Dato etiqueta="Observación" valor={d.observacion} />
        ) : (
          <Dato etiqueta={d.tipo === 'PRESTAMO' ? 'Nota' : 'Motivo'} valor={d.motivo} />
        )}
        {d.tipo === 'SINIESTRO' && <Dato etiqueta="Lugar" valor={d.lugar} />}
        {d.tipo === 'SINIESTRO' && <Dato etiqueta="Conductor" valor={d.conductor} />}
        {d.tipo === 'SINIESTRO' && <Dato etiqueta="Licencia" valor={d.licencia} />}
        {d.tipo === 'SINIESTRO' && (
          <Dato
            etiqueta="Daño a tercero"
            valor={
              d.danio
                ? `${d.danio.tipo ? TIPO_DANIO[d.danio.tipo] : ''} · ${d.danio.terceros} vehículo(s) tercero(s)`
                : 'No'
            }
          />
        )}
        {d.tipo !== 'MANTENIMIENTO' && (
          <Dato etiqueta={d.tipo === 'SINIESTRO' ? 'Fotos' : 'Fotos de partes'} valor={`${d.fotos}`} />
        )}
      </div>

      {d.tipo === 'SINIESTRO' && d.danio?.descripcion && (
        <p className="rounded-xl bg-primary/5 p-3 text-xs text-body-color dark:bg-white/5 dark:text-body-color-dark">
          Daño: {d.danio.descripcion}
        </p>
      )}

      {d.tipo === 'REVISION' && (
        <div className="grid grid-cols-2 gap-3">
          <div className="tarjeta p-4 text-center">
            <p className="text-2xl font-bold text-emerald-600">{d.accesoriosTiene ?? 0}</p>
            <p className="text-[11px] font-semibold text-body-color dark:text-body-color-dark">Accesorios que tiene</p>
          </div>
          <div className="tarjeta p-4 text-center">
            <p className={`text-2xl font-bold ${d.accesoriosFaltan?.length ? 'text-red-600' : 'text-emerald-600'}`}>
              {d.accesoriosFaltan?.length ?? 0}
            </p>
            <p className="text-[11px] font-semibold text-body-color dark:text-body-color-dark">
              {d.accesoriosFaltan?.length ? `Faltan: ${d.accesoriosFaltan.join(', ')}` : 'No falta ninguno'}
            </p>
          </div>
        </div>
      )}

      {d.tipo === 'REVISION' && (
        <div className="rounded-xl border border-stroke bg-white p-4 dark:border-stroke-dark dark:bg-dark">
          <p className="text-[10px] font-bold uppercase text-gray-500">Detalle de la revisión</p>
          <p className="mt-0.5 whitespace-pre-line text-sm leading-relaxed text-black dark:text-white">
            {d.detalleRevision || '—'}
          </p>
        </div>
      )}

      {d.tipo === 'MANTENIMIENTO' && (
        <p className="flex items-start gap-2 rounded-xl bg-primary/5 p-3 text-xs text-body-color dark:bg-white/5 dark:text-body-color-dark">
          <VscInfo className="mt-0.5 h-4 w-4 shrink-0" />
          Cuando el vehículo vuelva del taller, abre esta actividad para registrar el retorno y validar el mantenimiento
          contra la factura.
        </p>
      )}
    </div>
  );
};

import React from 'react';
import { VscFilePdf, VscInfo } from 'react-icons/vsc';
import { formatFechaHoraTexto } from '../../../utils/fecha';
import type { VehiculoControl } from '../types';
import { FORMATO_ACTA } from './textosActa';

export interface DatosResumenEntrega {
  vehiculo: VehiculoControl;
  persona: string;
  ci: string;
  cargo: string;
  zona: string;
  kilometraje: number;
  capacidadKg: number;
  fecha: string;
  hora: string;
  accesoriosTiene: number;
  accesoriosFaltan: string[];
  funcionamiento: boolean;
  sinDanos: boolean;
  fotos: number;
  observaciones: string;
}

const Dato: React.FC<{ etiqueta: string; valor?: React.ReactNode }> = ({ etiqueta, valor }) => (
  <div>
    <p className="text-[10px] font-bold uppercase text-gray-500">{etiqueta}</p>
    <p className="mt-0.5 text-sm font-semibold text-black dark:text-white">{valor || '—'}</p>
  </div>
);

export const ResumenEntrega: React.FC<{ d: DatosResumenEntrega }> = ({ d }) => (
  <div className="space-y-5">
    <div>
      <h3 className="text-lg font-bold text-black dark:text-white">Confirma el acta de entrega</h3>
      <p className="mt-1 text-xs text-body-color dark:text-body-color-dark">
        Revisa que todo esté correcto antes de registrar.
      </p>
    </div>

    <div className="grid grid-cols-2 gap-5 rounded-2xl border border-stroke bg-white p-5 dark:border-stroke-dark dark:bg-dark sm:grid-cols-3">
      <Dato etiqueta="Camioneta" valor={`${d.vehiculo.placa} · ${d.vehiculo.nombre}`} />
      <Dato etiqueta="Entrega a" valor={d.persona} />
      <Dato etiqueta="C.I." valor={d.ci} />
      <Dato etiqueta="Cargo" valor={d.cargo} />
      <Dato etiqueta="Zona asignada" valor={d.zona} />
      <Dato etiqueta="Kilometraje" valor={`${d.kilometraje.toLocaleString('es-BO')} km`} />
      <Dato
        etiqueta="Capacidad de carga"
        valor={`${d.capacidadKg.toLocaleString('es-BO')} kg (límite operativo ${Math.round(d.capacidadKg * FORMATO_ACTA.limiteOperativo).toLocaleString('es-BO')} kg)`}
      />
      <Dato etiqueta="Fecha y hora" valor={formatFechaHoraTexto(d.fecha, d.hora)} />
      <Dato
        etiqueta="Condiciones"
        valor={[
          d.funcionamiento ? 'Funcionamiento adecuado' : 'Con fallas de funcionamiento',
          d.sinDanos ? 'sin daños visibles' : 'con daños visibles',
        ].join(', ')}
      />
      <Dato etiqueta="Fotos" valor={String(d.fotos)} />
      <Dato etiqueta="Observaciones" valor={d.observaciones || 'Ninguna'} />
    </div>

    <div className="grid grid-cols-2 gap-3">
      <div className="tarjeta p-4 text-center">
        <p className="text-2xl font-bold text-emerald-600">{d.accesoriosTiene}</p>
        <p className="text-[11px] font-semibold text-body-color dark:text-body-color-dark">Accesorios entregados</p>
      </div>
      <div className="tarjeta p-4 text-center">
        <p className={`text-2xl font-bold ${d.accesoriosFaltan.length ? 'text-red-600' : 'text-emerald-600'}`}>
          {d.accesoriosFaltan.length}
        </p>
        <p className="text-[11px] font-semibold text-body-color dark:text-body-color-dark">
          {d.accesoriosFaltan.length ? `No se entregan: ${d.accesoriosFaltan.join(', ')}` : 'Se entregan todos'}
        </p>
      </div>
    </div>

    <ul className="space-y-2 rounded-xl bg-primary/5 p-4 text-xs text-body-color dark:bg-white/5 dark:text-body-color-dark">
      <li className="flex items-start gap-2">
        <VscInfo className="mt-0.5 h-4 w-4 shrink-0" />
        La camioneta queda asignada a {d.persona || 'la persona'}: no podrá recibir otra hasta que se dé de baja esta.
      </li>
      <li className="flex items-start gap-2">
        <VscFilePdf className="mt-0.5 h-4 w-4 shrink-0" />
        Se genera el acta en PDF ({FORMATO_ACTA.codigo}, revisión {FORMATO_ACTA.revision}) y se guarda en la carpeta de
        la camioneta en Información Vehicular. Después puedes subir ahí la copia firmada.
      </li>
    </ul>
  </div>
);

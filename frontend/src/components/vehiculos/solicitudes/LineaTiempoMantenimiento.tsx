import React from 'react';
import { VscCheck, VscClose, VscWarning } from 'react-icons/vsc';
import { formatFechaHora, formatFechaHoraTexto } from '../../../utils/fecha';
import type { ActividadDetalle } from '../types';
import type { SolicitudMantenimiento } from './types';

type Estado = 'hecho' | 'ahora' | 'espera' | 'observado' | 'detenido';

interface Paso {
  clave: string;
  titulo: string;
  detalle: string;
  estado: Estado;
}

interface Props {
  s: SolicitudMantenimiento;
  mant?: ActividadDetalle | null;
}

export const calcularPasos = (
  s: SolicitudMantenimiento,
  mant?: ActividadDetalle | null,
): { pasos: Paso[]; siguiente: string | null; cerrado: string | null } => {
  const terminada = s.estado === 'RECHAZADA' || s.estado === 'CANCELADA';
  const agendada = ['RESERVADA', 'COMPLETADA'].includes(s.estado);
  const ingreso = !!s.actividad_id || s.estado === 'COMPLETADA';
  const retorno = !!mant?.fecha_fin;
  const validada = !!mant && !!mant.validacion && mant.validacion !== 'PENDIENTE';

  const hechos = [true, agendada, ingreso, retorno, validada];
  const actual = hechos.findIndex((h) => !h);

  const detalles = [
    `${formatFechaHora(s.created_at)}${s.origen === 'ENCARGADO' && s.creada_por_nombre ? ` · ${s.creada_por_nombre}` : ''}`.replace(
      /^ · /,
      '',
    ),
    s.es_menor
      ? 'Servicio menor: sin aprobación ni fecha'
      : agendada
        ? `${formatFechaHoraTexto(s.fecha_agenda, s.hora_agenda_inicio)}${s.taller ? ` · ${s.taller}` : ''}`
        : 'Hoja firmada y fecha con el taller',
    ingreso
      ? mant
        ? formatFechaHoraTexto(mant.fecha_inicio, mant.hora_inicio)
        : (s.taller ?? '')
      : 'Cuando el vehículo llega al taller',
    retorno ? formatFechaHoraTexto(mant!.fecha_fin, mant!.hora_fin) : 'Fecha y hora de fin',
    validada
      ? mant!.validacion === 'VALIDADO'
        ? 'Factura y detalle validados'
        : 'Quedó observado'
      : 'Factura y detalle del taller',
  ];
  const titulos = [
    'Solicitud registrada',
    s.es_menor ? 'Sin aprobación' : 'Validada y agendada',
    'Ingreso al taller',
    'Retorno del taller',
    'Validación de factura',
  ];
  const claves = ['registro', 'agenda', 'ingreso', 'retorno', 'validacion'];

  const pasos: Paso[] = titulos.map((titulo, i) => {
    let estado: Estado = hechos[i] ? 'hecho' : i === actual ? 'ahora' : 'espera';
    if (terminada && !hechos[i]) estado = 'detenido';
    if (i === 4 && validada && mant?.validacion === 'OBSERVADO') estado = 'observado';
    return { clave: claves[i], titulo, detalle: detalles[i], estado };
  });

  if (terminada) {
    return {
      pasos,
      siguiente: null,
      cerrado:
        s.estado === 'RECHAZADA'
          ? 'La solicitud fue rechazada: el proceso terminó aquí.'
          : 'La solicitud fue cancelada: el proceso terminó aquí.',
    };
  }
  const siguientes = [
    '',
    s.es_menor
      ? 'Servicio menor: no necesita aprobación.'
      : 'Imprime la hoja, consigue la firma y pulsa «Validar y agendar» con la fecha del taller.',
    'Cuando el vehículo llegue al taller, pulsa «Ingresó al taller».',
    'Cuando el vehículo vuelva, pulsa «Devolución del taller» y registra la fecha y hora de fin.',
    'Sube la factura y el detalle del taller, y valida el mantenimiento más abajo.',
  ];
  if (actual === -1) {
    return {
      pasos,
      siguiente: null,
      cerrado:
        mant?.validacion === 'OBSERVADO'
          ? 'Mantenimiento observado: revisa la nota de validación.'
          : 'Proceso completo: el mantenimiento quedó validado.',
    };
  }
  return { pasos, siguiente: siguientes[actual], cerrado: null };
};

const CIRCULO: Record<Estado, string> = {
  hecho: 'bg-primary text-white',
  ahora:
    'border-2 border-primary bg-white text-primary ring-4 ring-primary/15 dark:bg-boxdark dark:text-white dark:border-white',
  espera:
    'border border-stroke bg-white text-body-color dark:border-stroke-dark dark:bg-boxdark dark:text-body-color-dark',
  observado: 'bg-amber-500 text-white',
  detenido: 'bg-red-100 text-red-600 dark:bg-red-950/40 dark:text-red-400',
};

export const LineaTiempoMantenimiento: React.FC<Props> = ({ s, mant }) => {
  const { pasos, siguiente, cerrado } = calcularPasos(s, mant);

  return (
    <section className="tarjeta p-5 sm:p-6" aria-label="Proceso del mantenimiento">
      <ol className="flex flex-col sm:flex-row">
        {pasos.map((p, i) => {
          const ultimo = i === pasos.length - 1;
          const lineaHecha = p.estado === 'hecho' || p.estado === 'observado';
          return (
            <li
              key={p.clave}
              className="relative flex gap-3 pb-5 last:pb-0 sm:flex-1 sm:flex-col sm:items-center sm:gap-2 sm:pb-0 sm:text-center"
              aria-current={p.estado === 'ahora' ? 'step' : undefined}
            >
              {!ultimo && (
                <span
                  aria-hidden
                  className={`absolute left-[15px] top-8 h-[calc(100%-2rem)] w-0.5 sm:left-[calc(50%+22px)] sm:top-4 sm:h-0.5 sm:w-[calc(100%-44px)] ${lineaHecha ? 'bg-primary' : 'bg-stroke dark:bg-stroke-dark'}`}
                />
              )}
              <span
                className={`relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold ${CIRCULO[p.estado]}`}
              >
                {p.estado === 'hecho' ? (
                  <VscCheck className="h-4 w-4" />
                ) : p.estado === 'detenido' ? (
                  <VscClose className="h-4 w-4" />
                ) : p.estado === 'observado' ? (
                  <VscWarning className="h-4 w-4" />
                ) : (
                  i + 1
                )}
              </span>
              <div className="min-w-0 sm:px-1">
                <p
                  className={`text-xs font-bold ${p.estado === 'espera' || p.estado === 'detenido' ? 'text-body-color dark:text-body-color-dark' : 'text-black dark:text-white'}`}
                >
                  {p.titulo}
                </p>
                {p.estado === 'ahora' && (
                  <span className="mt-0.5 inline-block rounded-md bg-primary px-1.5 py-0.5 text-[10px] font-bold text-white">
                    Te toca
                  </span>
                )}
                <p className="mt-0.5 text-[11px] leading-snug text-body-color dark:text-body-color-dark">{p.detalle}</p>
              </div>
            </li>
          );
        })}
      </ol>

      {(siguiente || cerrado) && (
        <p
          className={`mt-5 rounded-xl p-3 text-xs font-semibold ${cerrado && (s.estado === 'RECHAZADA' || s.estado === 'CANCELADA') ? 'bg-red-50 text-red-700 dark:bg-red-950/30 dark:text-red-300' : 'bg-primary/5 text-primary dark:bg-white/5 dark:text-white'}`}
        >
          {siguiente ? (
            <>
              <span className="font-bold">Siguiente paso: </span>
              {siguiente}
            </>
          ) : (
            cerrado
          )}
        </p>
      )}
    </section>
  );
};

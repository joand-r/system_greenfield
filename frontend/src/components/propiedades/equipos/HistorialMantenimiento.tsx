import React, { useState } from 'react';
import { VscAdd, VscSend, VscTools } from 'react-icons/vsc';
import { EstadoPill, type TonoFila } from '../../ui/TablaDatos';
import { Boton } from '../../ui/Boton';
import { BotonLink } from '../../ui/Controles';
import { Vacio } from '../comunes';
import { CuandoToca, EstadoTareaCelda, urgenciaTarea } from './CuandoToca';
import { useToast } from '../../../contexts/ToastContext';
import { usePropiedades } from '../../../services/propiedades/usePropiedades';
import { estadoTareas, solicitudAbiertaDeTarea, type EstadoTarea } from '../../../services/propiedades/store';
import { InsigniaSolicitud } from '../dominio/solicitudes';
import { cant, fechaCorta } from '../dominio/format';
import {
  detalleResultado,
  etiquetaResultado,
  historialDeTarea,
  trabajosSueltos,
  type HistorialTarea,
  type ResultadoTarea,
  type Veredicto,
} from './plazosMantenimiento';
import type { Equipo } from '../types';

export const tonoResultado = (v: Veredicto, fuerte: boolean): TonoFila =>
  v === 'tarde'
    ? fuerte
      ? 'peligro'
      : 'aviso'
    : v === 'temprano'
      ? fuerte
        ? 'aviso'
        : 'info'
      : v === 'a_tiempo'
        ? 'ok'
        : 'neutro';

const PUNTO: Record<string, string> = {
  ok: 'bg-emerald-500',
  aviso: 'bg-amber-500',
  peligro: 'bg-red-500',
  info: 'bg-sky-500',
  neutro: 'bg-gray-400',
};

const FRANJA: Record<EstadoTarea['estado'], string> = {
  vencida: 'border-l-red-500',
  proxima: 'border-l-amber-500',
  sin_historial: 'border-l-gray-400',
  al_dia: 'border-l-emerald-500',
};
const ORDEN: Record<EstadoTarea['estado'], number> = { vencida: 0, proxima: 1, sin_historial: 2, al_dia: 3 };

export const InsigniaResultado: React.FC<{ r: ResultadoTarea }> = ({ r }) => (
  <EstadoPill tono={tonoResultado(r.veredicto, r.fuerte)}>{etiquetaResultado(r)}</EstadoPill>
);

const VecesHechas: React.FC<{ h: HistorialTarea; un: string }> = ({ h, un }) => {
  const p = usePropiedades();
  const [todas, setTodas] = useState(false);
  const MAX = 3;
  const lista = todas ? h.registros : h.registros.slice(0, MAX);
  if (h.registros.length === 0 && !h.inicial)
    return <p className="text-xs text-body-color dark:text-body-color-dark">Todavía no se ha hecho.</p>;
  return (
    <div>
      <ol className="relative space-y-4 border-l-2 border-stroke pl-5 dark:border-stroke-dark">
        {lista.map((x) => {
          const tono = tonoResultado(x.resultado.veredicto, x.resultado.fuerte);
          const detalle = detalleResultado(x.resultado);
          const taller = x.mant.tallerId ? p.e.talleres.find((t) => t.id === x.mant.tallerId)?.nombre : null;
          return (
            <li key={x.mant.id} className="relative">
              <span
                className={`absolute -left-[1.72rem] top-1 h-3 w-3 rounded-full ring-4 ring-white dark:ring-[#2C2C2C] ${PUNTO[tono] ?? PUNTO.neutro}`}
              />
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <b className="text-sm text-black dark:text-white">{fechaCorta(x.mant.fecha)}</b>
                <span className="text-xs text-body-color dark:text-body-color-dark">
                  {cant(x.mant.lectura)} {un}
                </span>
                <InsigniaResultado r={x.resultado} />
                {detalle && <span className="text-[11px] text-body-color dark:text-body-color-dark">{detalle}</span>}
              </div>
              {(x.mant.descripcion || taller) && (
                <p className="mt-1 text-[11px] text-body-color dark:text-body-color-dark">
                  {[x.mant.descripcion, taller].filter(Boolean).join(' · ')}
                </p>
              )}
            </li>
          );
        })}
        {(todas || h.registros.length <= MAX) && h.inicial && (
          <li className="relative">
            <span
              className={`absolute -left-[1.72rem] top-1 h-3 w-3 rounded-full ring-4 ring-white dark:ring-[#2C2C2C] ${PUNTO.neutro}`}
            />
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-body-color dark:text-body-color-dark">
              <b className="text-sm text-black dark:text-white">
                {h.inicial.fecha ? fechaCorta(h.inicial.fecha) : 'Sin fecha'}
              </b>
              {h.inicial.lectura != null && (
                <span>
                  {cant(h.inicial.lectura)} {un}
                </span>
              )}
              <span>Anotada al crear la tarea</span>
            </div>
          </li>
        )}
      </ol>
      {h.registros.length > MAX && (
        <div className="mt-3 pl-5">
          <BotonLink tono="neutro" tamano="xs" subrayado onClick={() => setTodas(!todas)}>
            {todas ? 'Ver menos' : `Ver las ${h.registros.length - MAX} anteriores`}
          </BotonLink>
        </div>
      )}
    </div>
  );
};

export const TareasDelEquipo: React.FC<{
  equipo: Equipo;
  onRegistrar: (tareaId: number) => void;
  onSolicitar?: (tareaId: number) => void;
}> = ({ equipo: q, onRegistrar, onSolicitar }) => {
  const p = usePropiedades();
  const toast = useToast();
  const un = q.tipoMedidor === 'km' ? 'km' : 'h';
  const puede = p.puede.equiposRegistrar;
  const estados = estadoTareas(p.e, q);
  const activas = estados
    .slice()
    .sort(
      (a, b) => ORDEN[a.estado] - ORDEN[b.estado] || urgenciaTarea(b, q.tipoMedidor) - urgenciaTarea(a, q.tipoMedidor),
    );
  const inactivas = p.e.planTareas.filter((t) => t.equipoId === q.id && !t.activo);
  const sueltos = trabajosSueltos(p.e, q);
  const alternar = async (id: number) => {
    const r = await p.a.alternarTarea(id);
    if (!r.ok) toast.error('No se pudo cambiar', r.error);
  };
  const cada = (t: { cadaValor: number | null; cadaDias: number | null }) =>
    [t.cadaValor != null ? `${cant(t.cadaValor)} ${un}` : null, t.cadaDias != null ? `${t.cadaDias} días` : null]
      .filter(Boolean)
      .join(' o ');

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h2 className="font-titulo text-base font-bold text-black dark:text-white">Tareas de {q.nombre}</h2>
        <span className="text-xs text-body-color dark:text-body-color-dark">{q.codigo}</span>
      </div>

      {activas.length === 0 && inactivas.length === 0 && (
        <div className="tarjeta">
          <Vacio
            icono={VscTools}
            titulo="Este equipo no tiene tareas"
            texto="Agrega las que se repiten (cambio de aceite, engrase...) para que el sistema avise cuándo tocan."
          />
        </div>
      )}

      {activas.map((t) => {
        const abierta = solicitudAbiertaDeTarea(p.e, t.tarea.id);
        const sePuedePedir =
          !!onSolicitar && p.puede.solicitudes && !abierta && (t.estado === 'vencida' || t.estado === 'proxima');
        return (
          <section key={t.tarea.id} className={`tarjeta space-y-4 border-l-4 p-5 ${FRANJA[t.estado]}`}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="font-titulo text-base font-bold text-black dark:text-white">{t.tarea.nombre}</h3>
                <p className="text-xs text-body-color dark:text-body-color-dark">Cada {cada(t.tarea)}</p>
              </div>
              <EstadoTareaCelda tarea={t} tipoMedidor={q.tipoMedidor} />
            </div>
            <CuandoToca tarea={t} tipoMedidor={q.tipoMedidor} ocultarCada />
            {(puede || sePuedePedir || abierta) && (
              <div className="flex flex-wrap items-center gap-4">
                {puede && (
                  <Boton type="button" variante="soft" tamano="sm" onClick={() => onRegistrar(t.tarea.id)}>
                    <VscAdd className="h-4 w-4" /> Registrar
                  </Boton>
                )}
                {sePuedePedir && (
                  <Boton type="button" variante="secondary" tamano="sm" onClick={() => onSolicitar?.(t.tarea.id)}>
                    <VscSend className="h-4 w-4" /> Solicitar
                  </Boton>
                )}
                {abierta && (
                  <span className="flex items-center gap-2 text-xs">
                    <InsigniaSolicitud estado={abierta.estado} />
                    <b className="text-black dark:text-white">{abierta.numero}</b>
                  </span>
                )}
                {puede && (
                  <BotonLink tono="neutro" tamano="xs" subrayado onClick={() => alternar(t.tarea.id)}>
                    Desactivar
                  </BotonLink>
                )}
              </div>
            )}
            <div className="border-t border-stroke pt-4 dark:border-stroke-dark">
              <p className="mb-3 text-[11px] font-bold uppercase tracking-wider text-body-color dark:text-body-color-dark">
                Veces que se hizo
              </p>
              <VecesHechas h={historialDeTarea(p.e, q, t.tarea)} un={un} />
            </div>
          </section>
        );
      })}

      {inactivas.map((t) => (
        <section
          key={t.id}
          className="tarjeta space-y-3 border-l-4 border-l-gray-300 p-5 opacity-80 dark:border-l-gray-600"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="font-titulo text-base font-bold text-black dark:text-white">{t.nombre}</h3>
              <p className="text-xs text-body-color dark:text-body-color-dark">Cada {cada(t)} · Desactivada</p>
            </div>
            {puede && (
              <BotonLink tono="neutro" tamano="xs" subrayado onClick={() => alternar(t.id)}>
                Activar
              </BotonLink>
            )}
          </div>
          {historialDeTarea(p.e, q, t).registros.length > 0 && <VecesHechas h={historialDeTarea(p.e, q, t)} un={un} />}
        </section>
      ))}

      {sueltos.length > 0 && (
        <section className="tarjeta p-5">
          <h3 className="mb-3 font-titulo text-base font-bold text-black dark:text-white">Otros trabajos</h3>
          <ul className="divide-y divide-stroke text-xs dark:divide-stroke-dark">
            {sueltos.map((m) => (
              <li key={m.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5">
                <b className="text-sm text-black dark:text-white">{fechaCorta(m.fecha)}</b>
                <span className="text-body-color dark:text-body-color-dark">
                  {cant(m.lectura)} {un}
                </span>
                <EstadoPill tono={m.tipo === 'correctivo' ? 'peligro' : 'ok'}>
                  {m.tipo === 'correctivo' ? 'Correctivo' : 'Preventivo'}
                </EstadoPill>
                <span className="min-w-0 flex-1 text-black dark:text-white">{m.descripcion || '—'}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
};

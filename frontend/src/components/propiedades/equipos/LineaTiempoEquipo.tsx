import React, { useMemo, useState } from 'react';
import { VscTools } from 'react-icons/vsc';
import { LiaGasPumpSolid, LiaRoadSolid } from 'react-icons/lia';
import { usePropiedades } from '../../../services/propiedades/usePropiedades';
import { rendimientoCarga } from '../../../services/propiedades/store';
import { cant } from '../dominio/format';
import type { Equipo } from '../types';
import { etiquetaLote } from '../types';
import { Boton } from '../../ui/Boton';

type Tipo = 'uso' | 'mantenimiento' | 'combustible';

interface Evento {
  clave: string;
  tipo: Tipo;
  fecha: string;
  orden: number;
  titulo: string;
  detalle: string;
}

const ESTILO: Record<Tipo, { punto: string; icono: React.ComponentType<{ className?: string }> }> = {
  uso: { punto: 'bg-primary text-white dark:bg-emerald-600', icono: LiaRoadSolid },
  mantenimiento: { punto: 'bg-amber-500 text-white', icono: VscTools },
  combustible: { punto: 'bg-sky-600 text-white', icono: LiaGasPumpSolid },
};

const diaMes = (f: string): { dia: string; mes: string; anio: string } => {
  const d = new Date(`${f}T12:00:00`);
  return {
    dia: String(d.getDate()),
    mes: d.toLocaleDateString('es-BO', { month: 'short' }).replace('.', ''),
    anio: String(d.getFullYear()),
  };
};

const POR_VEZ = 20;

export const LineaTiempoEquipo: React.FC<{ equipo: Equipo }> = ({ equipo: q }) => {
  const p = usePropiedades();
  const un = q.tipoMedidor === 'horas' ? 'h' : 'km';
  const [ver, setVer] = useState(POR_VEZ);

  const eventos = useMemo(() => {
    const lista: Evento[] = [];
    p.e.bitacora
      .filter((b) => b.equipoId === q.id)
      .forEach((b) => {
        const trabajado = b.lecturaFinal - b.lecturaInicial;
        const que =
          [b.labor, etiquetaLote(p.e.lotes.find((l) => l.id === b.loteId))].filter(Boolean).join(' · ') ||
          [b.origen, b.destino].filter(Boolean).join(' → ') ||
          'Uso del equipo';
        lista.push({
          clave: `b${b.id}`,
          tipo: 'uso',
          fecha: b.fecha,
          orden: b.id,
          titulo: que,
          detalle: [b.operadorId ? p.operador(b.operadorId) : null, trabajado > 0 ? `${cant(trabajado)} ${un}` : null]
            .filter(Boolean)
            .join(' · '),
        });
      });
    p.e.mantenimientos
      .filter((m) => m.equipoId === q.id)
      .forEach((m) =>
        lista.push({
          clave: `m${m.id}`,
          tipo: 'mantenimiento',
          fecha: m.fecha,
          orden: m.id,
          titulo: m.descripcion || (m.tipo === 'preventivo' ? 'Mantenimiento preventivo' : 'Mantenimiento correctivo'),
          detalle: `${m.tipo === 'preventivo' ? 'Preventivo' : 'Correctivo'} · a los ${cant(m.lectura)} ${un}`,
        }),
      );
    p.e.cargas
      .filter((c) => c.equipoId === q.id)
      .forEach((c) => {
        const r = rendimientoCarga(p.e, c);
        lista.push({
          clave: `c${c.id}`,
          tipo: 'combustible',
          fecha: c.fecha,
          orden: c.id,
          titulo: `Cargó ${cant(c.litros)} L`,
          detalle: [`${cant(c.lectura)} ${un}`, r ? `${cant(r.valor)} ${r.unidad}` : null].filter(Boolean).join(' · '),
        });
      });
    return lista.sort((a, b) => b.fecha.localeCompare(a.fecha) || b.orden - a.orden);
  }, [p.e, q.id, un]);

  if (eventos.length === 0)
    return (
      <div className="tarjeta p-8 text-center text-sm text-body-color dark:text-body-color-dark">
        Todavía no hay nada registrado de este equipo.
      </div>
    );

  const anioActual = String(new Date().getFullYear());
  return (
    <div className="tarjeta p-5">
      <ol className="relative">
        {eventos.slice(0, ver).map((ev, i, arr) => {
          const { punto, icono: Icono } = ESTILO[ev.tipo];
          const f = diaMes(ev.fecha);
          const ultimo = i === arr.length - 1;
          return (
            <li key={ev.clave} className="relative flex gap-3 pb-5 last:pb-0">
              <div className="w-11 shrink-0 text-right leading-tight">
                <p className="font-titulo text-base font-bold text-black dark:text-white">{f.dia}</p>
                <p className="text-[10px] font-bold uppercase text-body-color dark:text-body-color-dark">
                  {f.mes}
                  {f.anio !== anioActual ? ` ${f.anio.slice(2)}` : ''}
                </p>
              </div>
              <div className="relative flex flex-col items-center">
                <span
                  className={`z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ring-4 ring-white dark:ring-0 ${punto}`}
                >
                  <Icono className="h-4 w-4" />
                </span>
                {!ultimo && (
                  <span className="absolute top-8 -bottom-5 w-px bg-stroke dark:bg-white/15" aria-hidden="true" />
                )}
              </div>
              <div className="min-w-0 flex-1 pt-0.5">
                <p className="truncate text-sm font-bold text-black dark:text-white">{ev.titulo}</p>
                {ev.detalle && (
                  <p className="truncate text-xs text-body-color dark:text-body-color-dark">{ev.detalle}</p>
                )}
              </div>
            </li>
          );
        })}
      </ol>
      {eventos.length > ver && (
        <div className="pt-4 text-center">
          <Boton type="button" variante="secondary" tamano="sm" onClick={() => setVer(ver + POR_VEZ)}>
            Ver más antiguos ({eventos.length - ver})
          </Boton>
        </div>
      )}
      <div className="mt-4 flex flex-wrap gap-4 border-t border-stroke pt-3 text-[11px] text-body-color dark:border-stroke-dark dark:text-body-color-dark">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-primary dark:bg-emerald-600" /> Uso
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-amber-500" /> Mantenimiento
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-sky-600" /> Combustible
        </span>
      </div>
    </div>
  );
};

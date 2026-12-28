import React, { useState } from 'react';
import { VscArrowRight, VscListFlat, VscTable } from 'react-icons/vsc';
import { Stepper, StepperStep, StepStatus } from '../ui/Stepper';
import { formatFechaHora } from '../../utils/fecha';
import { SegmentedSwitch } from '../ui/SegmentedSwitch';
import { HistorialTabla } from './HistorialTabla';
import { SkeletonTimeline } from '../ui/Skeleton';
import { BotonLink } from '../ui/Controles';

export type VistaHistorial = 'timeline' | 'tabla';
const CLAVE_VISTA = 'historial-vista';

export interface HistorialItem {
  id: string | number;
  titulo: string;
  fecha?: string | Date | null;
  badge?: string;
  badgeClase?: string;
  usuario?: string;
  descripcion?: React.ReactNode;
  resumen?: string;
  detalle?: React.ReactNode;
  onDetalle?: () => void;
  estado?: StepStatus;
}

interface Props {
  vistaPorDefecto?: VistaHistorial;
  items: HistorialItem[];
  cargando?: boolean;
  vacio?: string;
  tone?: 'auto' | 'dark';
  className?: string;
  conSwitch?: boolean;
}

export const HistorialTimeline: React.FC<Props> = ({
  items,
  cargando,
  vacio = 'Aún no hay eventos registrados.',
  tone = 'auto',
  className = '',
  conSwitch = true,
  vistaPorDefecto = 'timeline',
}) => {
  const [vista, setVista] = useState<VistaHistorial>(() => {
    try {
      const g = localStorage.getItem(CLAVE_VISTA);
      return g === 'tabla' || g === 'timeline' ? g : vistaPorDefecto;
    } catch {
      return vistaPorDefecto;
    }
  });
  const cambiarVista = (v: VistaHistorial) => {
    setVista(v);
    try {
      localStorage.setItem(CLAVE_VISTA, v);
    } catch {}
  };
  const claseTexto = tone === 'dark' ? 'text-white/50' : 'text-body-color dark:text-body-color-dark';

  if (cargando) return <SkeletonTimeline items={3} tono={tone === 'dark' ? 'oscuro' : 'auto'} className={className} />;
  if (items.length === 0) return <p className={`py-8 text-center text-xs font-semibold ${claseTexto}`}>{vacio}</p>;

  const steps: StepperStep[] = items.map((it, i) => ({
    id: it.id,
    status: it.estado ?? (i === 0 ? 'current' : 'done'),
    title: (
      <span className="flex flex-wrap items-center gap-2">
        {it.badge && (
          <span
            className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${it.badgeClase || 'bg-primary/10 text-primary dark:bg-white/10 dark:text-white'}`}
          >
            {it.badge}
          </span>
        )}
        <span>{it.titulo}</span>
      </span>
    ),
    meta: (
      <>
        {formatFechaHora(it.fecha)}
        {it.usuario && <span className="ml-2 opacity-80">· {it.usuario}</span>}
      </>
    ),
    description: it.descripcion,
    content:
      it.detalle ??
      (it.onDetalle && (
        <BotonLink type="button" onClick={it.onDetalle}>
          Ver detalle completo <VscArrowRight className="h-3.5 w-3.5" />
        </BotonLink>
      )),
  }));

  return (
    <div className={className}>
      {conSwitch && (
        <div className="mb-4 flex justify-end">
          <SegmentedSwitch
            aria-label="Vista del historial"
            value={vista}
            onChange={cambiarVista}
            options={[
              { value: 'timeline', label: 'Línea de tiempo', icon: VscListFlat },
              { value: 'tabla', label: 'Tabla', icon: VscTable },
            ]}
          />
        </div>
      )}
      {vista === 'tabla' ? (
        <HistorialTabla items={items} />
      ) : (
        <Stepper steps={steps} orientation="vertical" tone={tone} aria-label="Historial" />
      )}
    </div>
  );
};

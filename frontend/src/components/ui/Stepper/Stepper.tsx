import React from 'react';
import { IconType } from 'react-icons';
import { BotonLibre } from '../Controles';

export type StepStatus = 'done' | 'current' | 'pending' | 'error';

export interface StepperStep {
  id: string | number;
  /** Título del paso */
  title?: React.ReactNode;
  /** Texto corto bajo el título */
  description?: React.ReactNode;
  /** Dato secundario (p. ej. la fecha) */
  meta?: React.ReactNode;
  /** Contenido libre debajo (solo orientación vertical) */
  content?: React.ReactNode;
  /** Estado explícito. Si no se indica se calcula con `activeStep`. */
  status?: StepStatus;
  /** Ícono dentro del nodo (opcional) */
  icon?: IconType;
}

export interface StepperProps {
  steps: StepperStep[];
  /**
   * Índice del paso actual (empieza en 0). Los anteriores quedan "done" y los siguientes "pending".
   * Se ignora en los pasos que traen `status`.
   */
  activeStep?: number;
  orientation?: 'horizontal' | 'vertical';
  /** 'dark' fuerza colores para fondos oscuros; 'auto' sigue el tema claro/oscuro de la app */
  tone?: 'auto' | 'dark';
  onStepClick?: (index: number, step: StepperStep) => void;
  className?: string;
  'aria-label'?: string;
}

const estadoDe = (step: StepperStep, i: number, active?: number): StepStatus => {
  if (step.status) return step.status;
  if (active === undefined) return 'done';
  return i < active ? 'done' : i === active ? 'current' : 'pending';
};

const colores = (tone: 'auto' | 'dark') =>
  tone === 'dark'
    ? {
        anillo: 'border-white',
        punto: 'bg-white',
        linea: 'bg-white',
        lineaPend: 'bg-white/15',
        pendiente: 'bg-white/25',
        titulo: 'text-white',
        texto: 'text-white/60',
        error: 'border-red-400',
        errorPunto: 'bg-red-400',
      }
    : {
        anillo: 'border-primary dark:border-white',
        punto: 'bg-primary dark:bg-white',
        linea: 'bg-primary dark:bg-white',
        lineaPend: 'bg-stroke dark:bg-white/15',
        pendiente: 'bg-gray-300 dark:bg-white/25',
        titulo: 'text-black dark:text-white',
        texto: 'text-body-color dark:text-body-color-dark',
        error: 'border-red-500',
        errorPunto: 'bg-red-500',
      };

/**
 * Stepper / línea de tiempo reutilizable.
 * - horizontal: nodos unidos por líneas, con título debajo (ideal para progreso por etapas).
 * - vertical: nodos a la izquierda y contenido a la derecha (ideal para historiales).
 */
export const Stepper: React.FC<StepperProps> = ({
  steps,
  activeStep,
  orientation = 'horizontal',
  tone = 'auto',
  onStepClick,
  className = '',
  'aria-label': ariaLabel,
}) => {
  const c = colores(tone);
  const estados = steps.map((s, i) => estadoDe(s, i, activeStep));

  const Nodo: React.FC<{ i: number }> = ({ i }) => {
    const st = estados[i];
    const Icono = steps[i].icon;
    if (st === 'pending') {
      return (
        <span className="flex h-7 w-7 shrink-0 items-center justify-center">
          <span className={`h-2.5 w-2.5 rounded-full ${c.pendiente}`} />
        </span>
      );
    }
    const anillo = st === 'error' ? c.error : c.anillo;
    const punto = st === 'error' ? c.errorPunto : c.punto;
    return (
      <span className="relative flex h-7 w-7 shrink-0 items-center justify-center">
        {st === 'current' && <span className={`absolute inset-0 animate-ping rounded-full border-2 opacity-30 ${anillo}`} aria-hidden="true" />}
        <span className={`flex h-7 w-7 items-center justify-center rounded-full border-[3px] bg-transparent ${anillo}`}>
          {Icono ? <Icono className={`h-3 w-3 ${tone === 'dark' ? 'text-white' : 'text-primary dark:text-white'}`} /> : <span className={`h-2 w-2 rounded-full ${punto}`} />}
        </span>
      </span>
    );
  };

  const envolver = (i: number, hijo: React.ReactNode) =>
    onStepClick ? (
      <BotonLibre type="button" onClick={() => onStepClick(i, steps[i])} className="rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-primary dark:focus-visible:ring-white" aria-label={typeof steps[i].title === 'string' ? (steps[i].title as string) : `Paso ${i + 1}`}>
        {hijo}
      </BotonLibre>
    ) : (
      hijo
    );

  if (orientation === 'vertical') {
    return (
      <ol className={`relative ${className}`} aria-label={ariaLabel}>
        {steps.map((s, i) => {
          const ultimo = i === steps.length - 1;
          const lineaHecha = estados[i] === 'done' && estados[i + 1] !== 'pending';
          return (
            <li key={s.id} className={`relative flex gap-4 ${ultimo ? '' : 'pb-6'}`} aria-current={estados[i] === 'current' ? 'step' : undefined}>
              {!ultimo && <span className={`absolute left-[13px] top-7 bottom-0 w-0.5 rounded-full ${lineaHecha ? c.linea : c.lineaPend}`} aria-hidden="true" />}
              {envolver(i, <Nodo i={i} />)}
              <div className="min-w-0 flex-1 pt-0.5">
                {(s.title || s.meta) && (
                  <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                    {s.title && <div className={`text-sm font-bold ${c.titulo}`}>{s.title}</div>}
                    {s.meta && <div className={`text-[11px] font-medium ${c.texto}`}>{s.meta}</div>}
                  </div>
                )}
                {s.description && <div className={`mt-0.5 text-xs ${c.texto}`}>{s.description}</div>}
                {s.content && <div className="mt-2">{s.content}</div>}
              </div>
            </li>
          );
        })}
      </ol>
    );
  }

  return (
    <ol className={`flex w-full items-start ${className}`} aria-label={ariaLabel}>
      {steps.map((s, i) => {
        const ultimo = i === steps.length - 1;
        const lineaHecha = estados[i] === 'done' && estados[i + 1] !== 'pending';
        return (
          <li key={s.id} className={`flex flex-col ${ultimo ? '' : 'flex-1'}`} aria-current={estados[i] === 'current' ? 'step' : undefined}>
            <div className="flex items-center">
              {envolver(i, <Nodo i={i} />)}
              {!ultimo && <span className={`mx-1 h-1 flex-1 rounded-full transition-colors duration-500 ${lineaHecha ? c.linea : c.lineaPend}`} aria-hidden="true" />}
            </div>
            {(s.title || s.description) && (
              <div className="mt-2 max-w-[9rem]">
                {s.title && <p className={`text-xs font-bold ${c.titulo}`}>{s.title}</p>}
                {s.description && <p className={`text-[11px] ${c.texto}`}>{s.description}</p>}
              </div>
            )}
          </li>
        );
      })}
    </ol>
  );
};

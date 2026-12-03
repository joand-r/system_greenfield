import React from 'react';
import { Stepper, StepperProps } from './Stepper';

interface Props extends Omit<StepperProps, 'orientation'> {
  /** Texto de estado bajo el stepper, p. ej. "Descargando 2/3..." */
  label?: React.ReactNode;
  /** Botón u otro elemento de acción (p. ej. "Reiniciar") */
  action?: React.ReactNode;
}

/** Stepper horizontal centrado con texto de estado y una acción opcional (como el ejemplo de progreso) */
export const StepperProgress: React.FC<Props> = ({ label, action, className = '', ...stepper }) => (
  <div className={`flex flex-col items-center gap-5 ${className}`}>
    <div className="w-full max-w-sm">
      <Stepper {...stepper} orientation="horizontal" />
    </div>
    {label && (
      <p className={`text-sm font-semibold ${stepper.tone === 'dark' ? 'text-white' : 'text-black dark:text-white'}`} role="status" aria-live="polite">
        {label}
      </p>
    )}
    {action}
  </div>
);

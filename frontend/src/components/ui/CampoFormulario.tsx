import React, { useId } from 'react';

interface Props {
  etiqueta: string;
  requerido?: boolean;
  error?: string;
  ayuda?: string;
  children: React.ReactNode;
  className?: string;
}

type PropsControl = { id?: string; 'aria-describedby'?: string; 'aria-invalid'?: boolean; 'aria-required'?: boolean };

export const CampoFormulario: React.FC<Props> = ({ etiqueta, requerido, error, ayuda, children, className = '' }) => {
  const id = useId();
  const idMensaje = `${id}-mensaje`;
  const hayMensaje = Boolean(error || ayuda);
  const control =
    React.isValidElement<PropsControl>(children) && typeof children.type !== 'symbol' && !children.props.id
      ? React.cloneElement(children, {
          id,
          ...(hayMensaje && { 'aria-describedby': idMensaje }),
          ...(error && { 'aria-invalid': true }),
          ...(requerido && { 'aria-required': true }),
        })
      : children;
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-xs font-bold text-black dark:text-white">
        {etiqueta} {requerido && <span className="text-red-500">*</span>}
      </label>
      {control}
      {error ? (
        <p id={idMensaje} role="alert" className="mt-1 text-[11px] font-semibold text-red-600 dark:text-red-300">
          {error}
        </p>
      ) : (
        ayuda && (
          <p id={idMensaje} className="mt-1 text-[11px] text-body-color dark:text-gray-300">
            {ayuda}
          </p>
        )
      )}
    </div>
  );
};

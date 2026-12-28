import React from 'react';
import { IconType } from 'react-icons';
import { BotonRegresar } from './BotonRegresar';
import { useEmbebido } from '../../contexts/EmbebidoContext';

interface Props {
  titulo: string;
  descripcion?: string;
  junto?: React.ReactNode;
  icono?: IconType;
  regresarA?: string | false;
  meta?: React.ReactNode;
  acciones?: React.ReactNode;
}

export const EncabezadoPagina: React.FC<Props> = ({
  titulo,
  descripcion,
  junto,
  icono: Icono,
  regresarA = '/admin/panel',
  meta,
  acciones,
}) => {
  const embebido = useEmbebido();
  return (
    <header className="space-y-3 font-fruitela">
      {regresarA !== false && !embebido && <BotonRegresar a={regresarA} />}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          {Icono && (
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary text-white">
              <Icono className="h-6 w-6" />
            </span>
          )}
          <div className="min-w-0">
            {junto ? (
              <div className="flex items-center gap-2">
                <h1 className="font-titulo text-2xl font-bold text-black dark:text-white">{titulo}</h1>
                {junto}
              </div>
            ) : (
              <h1 className="font-titulo text-2xl font-bold text-black dark:text-white">{titulo}</h1>
            )}
            {descripcion && <p className="text-xs text-body-color dark:text-body-color-dark">{descripcion}</p>}
          </div>
        </div>

        {(meta || acciones) && (
          <div className="flex flex-wrap items-center gap-3">
            {meta && (
              <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary dark:bg-white/10 dark:text-white">
                {meta}
              </span>
            )}
            {acciones}
          </div>
        )}
      </div>
    </header>
  );
};

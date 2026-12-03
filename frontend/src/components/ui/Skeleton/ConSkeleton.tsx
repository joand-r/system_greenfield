import React from 'react';

interface Props {
  cargando: boolean;
  /** Skeleton que se muestra mientras carga (ver presets) */
  skeleton: React.ReactNode;
  children: React.ReactNode;
}

/** Muestra el skeleton mientras `cargando` es true y el contenido real al terminar. */
export const ConSkeleton: React.FC<Props> = ({ cargando, skeleton, children }) => <>{cargando ? skeleton : children}</>;

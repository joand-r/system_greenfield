import React from 'react';

interface Props {
  titulo: string;
  subtitulo?: string;
  children: React.ReactNode;
  className?: string;
}

/** Tarjeta que contiene un gráfico, con su título y una línea que explica qué se está viendo */
export const PanelGrafico: React.FC<Props> = ({ titulo, subtitulo, children, className = '' }) => (
  <section className={`tarjeta p-5 ${className}`}>
    <h2 className="text-sm font-bold text-black dark:text-white">{titulo}</h2>
    {subtitulo && <p className="mb-4 text-[11px] text-body-color dark:text-body-color-dark">{subtitulo}</p>}
    {!subtitulo && <div className="mb-4" />}
    {children}
  </section>
);

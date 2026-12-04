import React, { ReactNode } from 'react';
import { VscGraph } from 'react-icons/vsc';
import type { Lote, CenterTrials, Fase } from '../../services/trials/trials.service';
import { USO, hectareas } from './geometria';

/** Tarjeta de vidrio con encabezado: base de todas las tarjetas de datos del módulo */
export const TarjetaVidrio: React.FC<{ titulo: string; icono?: React.ElementType; derecha?: ReactNode; children: ReactNode; className?: string }> = ({
  titulo,
  icono: Icono,
  derecha,
  children,
  className = '',
}) => (
  <section className={`vidrio p-4 font-fruitela ${className}`} onPointerDown={(e) => e.stopPropagation()} onClick={(e) => e.stopPropagation()}>
    <header className="mb-3 flex items-center justify-between gap-2">
      <h3 className="flex items-center gap-2 font-titulo text-xs font-bold uppercase tracking-wider text-black/70 dark:text-white/70">
        {Icono && <Icono className="text-sm text-primary dark:text-emerald-300" />}
        {titulo}
      </h3>
      {derecha}
    </header>
    {children}
  </section>
);

const Dato: React.FC<{ etiqueta: string; valor: ReactNode }> = ({ etiqueta, valor }) => (
  <div className="min-w-0">
    <p className="vidrio-suave text-[10px] font-bold uppercase tracking-wide">{etiqueta}</p>
    <p className="truncate text-sm font-bold">{valor}</p>
  </div>
);

export const ChipUso: React.FC<{ fase: Fase }> = ({ fase }) => (
  <span className="inline-flex items-center gap-1.5 rounded-full bg-black/5 px-2.5 py-1 text-[11px] font-bold dark:bg-white/10">
    <span className="h-2 w-2 rounded-full" style={{ background: USO[fase.uso].color }} />
    {fase.nombre}
    <span className="vidrio-suave font-semibold">
      F{fase.franja_desde}–{fase.franja_hasta}
    </span>
  </span>
);

export const TarjetaResumen: React.FC<{ center: CenterTrials; lote?: Lote | null; lotes: Lote[]; codigoParcela?: string | null }> = ({
  center,
  lote,
  lotes,
  codigoParcela,
}) => {
  if (!lote) {
    const parcelas = lotes.reduce((a, l) => a + l.parcelas_total, 0);
    return (
      <TarjetaVidrio titulo="Resumen del center" icono={VscGraph}>
        <p className="mb-3 font-titulo text-lg font-bold leading-tight">{center.nombre}</p>
        <div className="grid grid-cols-2 gap-3">
          <Dato etiqueta="Lotes" valor={lotes.length} />
          <Dato etiqueta="Parcelas" valor={parcelas} />
          <Dato etiqueta="Superficie" valor={hectareas(center.superficie_ha)} />
          <Dato etiqueta="Suelo" valor={center.suelo || '—'} />
        </div>
        <p className="vidrio-suave mt-3 text-[11px] font-semibold">Toca un lote del mapa para ver su detalle.</p>
      </TarjetaVidrio>
    );
  }
  return (
    <TarjetaVidrio titulo="Resumen del lote" icono={VscGraph} derecha={<span className="rounded-full bg-primary px-2.5 py-0.5 text-[11px] font-bold text-white dark:bg-white dark:text-primary">Lote {lote.numero}</span>}>
      <p className="mb-3 font-titulo text-lg font-bold leading-tight">{lote.nombre || `Lote ${lote.numero}`}</p>
      <div className="grid grid-cols-2 gap-3">
        <Dato etiqueta="Franjas" valor={lote.n_franjas} />
        <Dato etiqueta="Columnas" valor={lote.n_columnas} />
        <Dato etiqueta="Parcelas" valor={lote.parcelas_total} />
        <Dato etiqueta="Superficie" valor={hectareas(lote.superficie_ha)} />
      </div>
      {lote.fases.length > 0 ? (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {lote.fases.map((f) => (
            <ChipUso key={f.id} fase={f} />
          ))}
        </div>
      ) : (
        <p className="vidrio-suave mt-3 text-[11px] font-semibold">Sin fases definidas en esta campaña.</p>
      )}
      {codigoParcela && (
        <div className="mt-3 rounded-xl border border-black/10 bg-black/5 p-2.5 dark:border-white/10 dark:bg-white/5">
          <p className="vidrio-suave text-[10px] font-bold uppercase tracking-wide">Parcela</p>
          <p className="text-sm font-bold">{codigoParcela}</p>
        </div>
      )}
    </TarjetaVidrio>
  );
};

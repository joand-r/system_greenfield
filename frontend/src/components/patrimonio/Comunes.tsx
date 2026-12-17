import React from 'react';
import { VscArchive, VscError, VscFileMedia, VscInfo, VscPass, VscSync, VscWarning } from 'react-icons/vsc';
import { EstadoPill } from '../ui/TablaDatos';
import { ESTADOS, TIPOS, type DocPatrimonio, type EstadoDoc, type Inmueble, type TipoDoc, diasPara, estadoDe, estadoTexto, fechaCorta } from './datos';

/** Aviso fijo arriba de cada pantalla de Patrimonio mientras es solo diseño */
export const AvisoDiseno: React.FC = () => (
  <div role="note" className="flex items-center gap-2.5 rounded-2xl border border-sky-500/25 bg-sky-500/10 px-4 py-2 text-xs text-sky-800 dark:text-sky-200">
    <VscInfo className="h-4 w-4 shrink-0" />
    <p><span className="font-bold">Vista de diseño:</span> datos de ejemplo, no se guarda nada.</p>
  </div>
);

/** Insignia del estado calculado del documento */
export const EstadoDocPill: React.FC<{ doc: DocPatrimonio }> = ({ doc }) => {
  const e = ESTADOS[estadoDe(doc)];
  return <EstadoPill tono={e.tono}>{estadoTexto(doc)}</EstadoPill>;
};

/** Icono cuadrado de color de cada tipo de documento */
export const IconoTipo: React.FC<{ tipo: TipoDoc; grande?: boolean }> = ({ tipo, grande }) => {
  const t = TIPOS[tipo];
  const Icono = t.icono;
  return (
    <span className={`flex shrink-0 items-center justify-center rounded-xl ${t.chip} ${grande ? 'h-12 w-12' : 'h-9 w-9'}`}>
      <Icono className={grande ? 'h-6 w-6' : 'h-4 w-4'} />
    </span>
  );
};

const FONDOS = ['from-emerald-700 to-emerald-950', 'from-sky-700 to-slate-900', 'from-amber-700 to-stone-900', 'from-teal-700 to-cyan-950', 'from-lime-700 to-green-950'];

/** Foto del inmueble. En la vista de diseño es un recuadro de color de ejemplo (no hay fotos reales). */
export const FotoInmueble: React.FC<{ inmueble: Pick<Inmueble, 'id' | 'nombre' | 'foto'>; tam?: 'sm' | 'lg' }> = ({ inmueble, tam = 'sm' }) => {
  const caja = tam === 'lg' ? 'h-36 w-full rounded-xl' : 'h-10 w-10 shrink-0 rounded-lg';
  if (!inmueble.foto) {
    return <span className={`flex items-center justify-center border border-dashed border-stroke text-body-color dark:border-stroke-dark dark:text-body-color-dark ${caja}`} aria-label={`${inmueble.nombre}: sin foto`}>{tam === 'lg' ? <span className="text-[11px]">Sin foto</span> : <VscFileMedia className="h-4 w-4" />}</span>;
  }
  return (
    <span role="img" aria-label={`Foto de ${inmueble.nombre} (ejemplo)`} className={`flex items-center justify-center bg-gradient-to-br text-white/70 ${FONDOS[inmueble.id % FONDOS.length]} ${caja}`}>
      <VscFileMedia className={tam === 'lg' ? 'h-8 w-8' : 'h-4 w-4'} />
    </span>
  );
};

const TONOS: Record<EstadoDoc, { caja: string; icono: string; texto: string; Icono: React.ElementType }> = {
  VIGENTE: { caja: 'border-emerald-300 bg-emerald-50 dark:border-emerald-500/40 dark:bg-emerald-500/10', icono: 'bg-emerald-600 text-white', texto: 'text-emerald-800 dark:text-emerald-300', Icono: VscPass },
  POR_VENCER: { caja: 'border-amber-300 bg-amber-50 dark:border-amber-500/40 dark:bg-amber-500/10', icono: 'bg-amber-500 text-white', texto: 'text-amber-800 dark:text-amber-300', Icono: VscWarning },
  VENCIDO: { caja: 'border-red-300 bg-red-50 dark:border-red-500/40 dark:bg-red-500/10', icono: 'bg-red-600 text-white', texto: 'text-red-800 dark:text-red-300', Icono: VscError },
  EN_TRAMITE: { caja: 'border-sky-300 bg-sky-50 dark:border-sky-500/40 dark:bg-sky-500/10', icono: 'bg-sky-600 text-white', texto: 'text-sky-800 dark:text-sky-300', Icono: VscSync },
  ARCHIVADO: { caja: 'border-stroke bg-gray-light/60 dark:border-white/15 dark:bg-white/5', icono: 'bg-gray-500 text-white', texto: 'text-body-color dark:text-body-color-dark', Icono: VscArchive },
};

/** Banner grande del estado: color según el estado, la palabra bien visible y los días que faltan (o que pasaron) */
export const BannerVigencia: React.FC<{ doc: DocPatrimonio; children?: React.ReactNode }> = ({ doc, children }) => {
  const estado = estadoDe(doc);
  const t = TONOS[estado];
  const dias = diasPara(doc.vence);
  const vencido = dias !== null && dias < 0;
  return (
    <section className={`rounded-2xl border-2 p-5 shadow-sm ${t.caja}`} aria-label={`Estado: ${estadoTexto(doc)}`}>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <span className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-full ${t.icono}`}><t.Icono className="h-7 w-7" /></span>
          <div>
            <p className={`font-titulo text-2xl font-bold leading-tight ${t.texto}`}>{estadoTexto(doc)}</p>
            <p className="text-sm font-semibold text-black dark:text-white">{doc.vence ? `Caduca el ${fechaCorta(doc.vence)}` : 'Sin fecha de caducidad'}</p>
          </div>
        </div>
        {dias !== null && (
          <div className="text-right">
            <p className={`font-titulo text-4xl font-bold leading-none tabular-nums ${t.texto}`}>{Math.abs(dias)}</p>
            <p className="mt-1 text-xs font-bold text-black dark:text-white">{Math.abs(dias) === 1 ? 'día' : 'días'} {vencido ? 'de vencido' : 'para caducar'}</p>
          </div>
        )}
      </div>
      {children}
    </section>
  );
};

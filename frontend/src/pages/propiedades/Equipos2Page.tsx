import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { VscBook, VscCalendar, VscDashboard, VscTools } from 'react-icons/vsc';
import { LiaGasPumpSolid, LiaTractorSolid, LiaTruckPickupSolid } from 'react-icons/lia';
import { PaginaProp, Vacio } from '../../components/propiedades/comunes';
import { IconoTanque, colorPorNivel } from '../../components/propiedades/TarjetaTanque';
import { CampoBusqueda } from '../../components/ui/CampoBusqueda';
import { ImagenAmpliable } from '../../components/ui/VisorArchivo';
import { usePropiedades } from '../../services/propiedades/usePropiedades';
import { esCombustible, esTanque } from '../../services/propiedades/store';
import { cant } from '../../components/propiedades/format';
import type { Equipo } from '../../components/propiedades/types';

type Vista = 'resumen' | 'bitacora' | 'plan' | 'mantenimientos' | 'combustible';

/** Los 5 botones de cada equipo (los mismos apartados de su hoja de vida) */
const BOTONES: { vista: Vista; texto: string; icono: React.ElementType }[] = [
  { vista: 'resumen', texto: 'Resumen', icono: VscDashboard },
  { vista: 'bitacora', texto: 'Bitácora de uso', icono: VscBook },
  { vista: 'plan', texto: 'Plan de mantenimiento', icono: VscCalendar },
  { vista: 'mantenimientos', texto: 'Mantenimientos', icono: VscTools },
  { vista: 'combustible', texto: 'Combustible', icono: LiaGasPumpSolid },
];

/** Palabra y color del nivel: se entiende sin leer números */
const palabraNivel = (nivel: number | null): { texto: string; clase: string } => {
  if (nivel === null) return { texto: '', clase: '' };
  if (nivel < 0.2) return { texto: 'Bajo', clase: 'bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-300' };
  if (nivel < 0.5) return { texto: 'Medio', clase: 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300' };
  return { texto: 'Bien', clase: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300' };
};

/** Equipos 2: tarjetas grandes y fáciles de usar (foto, código, nombre, tanque y los 5 apartados) */
export const Equipos2Page: React.FC = () => {
  const p = usePropiedades();
  const [buscar, setBuscar] = useState('');
  useEffect(() => {
    document.title = 'Equipos 2 | Propiedades';
  }, []);

  const equipos = p.e.equipos.filter((q) => p.enVisibles(q.propiedadId));
  const texto = buscar.trim().toLowerCase();
  const visibles = texto ? equipos.filter((q) => `${q.nombre} ${q.codigo}`.toLowerCase().includes(texto)) : equipos;

  const combustibles = useMemo(() => p.e.items.filter((i) => esCombustible(p.e, i)), [p.e]);
  const litrosDe = (depositoId: number) => combustibles.reduce((s, i) => s + p.stockDe(depositoId, i.id), 0);

  /** Tanque del equipo: el último del que se le cargó; si nunca se le cargó, el tanque de su propiedad con más combustible */
  const tanqueDe = (q: Equipo) => {
    if (!q.combustibleItemId) return { tipo: 'no_usa' as const };
    const ultima = p.e.cargas.filter((c) => c.equipoId === q.id).sort((a, b) => b.fecha.localeCompare(a.fecha) || b.id - a.id)[0];
    const deCarga = ultima ? p.e.depositos.find((d) => d.id === ultima.depositoId) : undefined;
    const d = deCarga ?? p.e.depositos.filter((x) => x.propiedadId === q.propiedadId && esTanque(p.e, x)).sort((a, b) => litrosDe(b.id) - litrosDe(a.id))[0];
    if (!d) return { tipo: 'sin_tanque' as const };
    const litros = litrosDe(d.id);
    const nivel = d.capacidadL ? Math.max(0, Math.min(1, litros / d.capacidadL)) : null;
    return { tipo: 'tanque' as const, d, litros, nivel };
  };

  return (
    <PaginaProp sinPropiedad titulo="Equipos 2" descripcion="Elige un equipo y toca lo que necesitas." icono={LiaTractorSolid} meta={`${equipos.length} equipo${equipos.length === 1 ? '' : 's'}`}>
      {equipos.length === 0 ? (
        <div className="tarjeta">
          <Vacio icono={LiaTractorSolid} titulo="Todavía no hay equipos" texto="Cuando habilites maquinaria en Equipos 1, aparecerá aquí." />
        </div>
      ) : (
        <>
          <CampoBusqueda tamano="grande" value={buscar} onChange={setBuscar} placeholder="Buscar por nombre o código..." />
          {visibles.length === 0 && (
            <div className="tarjeta">
              <Vacio icono={LiaTractorSolid} titulo="No hay equipos con ese nombre" texto="Revisa lo que escribiste." />
            </div>
          )}
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {visibles.map((q) => {
              const Icono = q.tipoActivo === 'VEHICULO' ? LiaTruckPickupSolid : LiaTractorSolid;
              const t = tanqueDe(q);
              return (
                <article key={q.id} className="tarjeta flex flex-col overflow-hidden !rounded-3xl" aria-label={q.nombre}>
                  {/* Foto de la maquinaria (la del activo); si no tiene, un dibujo grande */}
                  <div className="relative aspect-[16/9] w-full bg-primary/10 dark:bg-white/5">
                    {q.fotoUrl ? (
                      <ImagenAmpliable src={q.fotoUrl} alt={q.nombre} claseBoton="block h-full w-full" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-primary/70 dark:text-white/50">
                        <Icono className="h-24 w-24" aria-hidden="true" />
                      </div>
                    )}
                    <span className="absolute left-3 top-3 rounded-full bg-primary px-4 py-1.5 text-base font-extrabold tracking-wide text-white shadow-lg ring-2 ring-white/70">{q.codigo}</span>
                  </div>

                  <div className="flex flex-1 flex-col gap-4 p-4 sm:p-5">
                    <h2 className="font-titulo text-2xl font-extrabold leading-tight text-black dark:text-white">{q.nombre}</h2>

                    {/* Estado actual del tanque */}
                    {t.tipo === 'tanque' ? (
                      <div className="flex items-center gap-4 rounded-2xl bg-gray-50 p-3 dark:bg-white/5">
                        <IconoTanque nivel={t.nivel ?? (t.litros > 0 ? 0.5 : 0)} color={colorPorNivel(t.nivel)} className="h-20 w-16 shrink-0" />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold uppercase tracking-wide text-body-color dark:text-body-color-dark">Tanque</p>
                          {t.nivel !== null ? (
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                              <span className="text-3xl font-extrabold leading-none text-black dark:text-white">{Math.round(t.nivel * 100)} %</span>
                              <span className={`rounded-full px-3 py-1 text-sm font-extrabold ${palabraNivel(t.nivel).clase}`}>{palabraNivel(t.nivel).texto}</span>
                            </div>
                          ) : (
                            <span className="text-3xl font-extrabold leading-none text-black dark:text-white">{cant(t.litros)} L</span>
                          )}
                          {t.nivel !== null && <p className="mt-1 text-sm font-semibold text-body-color dark:text-body-color-dark">{cant(t.litros)} L</p>}
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center gap-4 rounded-2xl bg-gray-50 p-3 text-body-color dark:bg-white/5 dark:text-body-color-dark">
                        <LiaGasPumpSolid className="h-12 w-12 shrink-0 opacity-50" aria-hidden="true" />
                        <p className="text-base font-bold">{t.tipo === 'no_usa' ? 'No usa combustible' : 'Sin tanque'}</p>
                      </div>
                    )}

                    {/* Botones grandes */}
                    <div className="mt-auto grid grid-cols-2 gap-3">
                      {BOTONES.map((b, i) => {
                        const I = b.icono;
                        return (
                          <Link
                            key={b.vista}
                            to={`/admin/propiedades/equipos-2/${q.id}?vista=${b.vista}`}
                            className={`flex min-h-[88px] flex-col items-center justify-center gap-1.5 rounded-2xl bg-primary px-2 py-3 text-center text-base font-bold leading-tight text-white shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-lg focus:outline-none focus-visible:ring-4 focus-visible:ring-primary/40 active:scale-[0.97] dark:ring-1 dark:ring-white/20 ${i === BOTONES.length - 1 ? 'col-span-2' : ''}`}
                          >
                            <I className="h-8 w-8" aria-hidden="true" />
                            {b.texto}
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}
    </PaginaProp>
  );
};

export default Equipos2Page;

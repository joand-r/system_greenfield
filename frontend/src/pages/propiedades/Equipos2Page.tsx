import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { VscBook, VscCalendar, VscDashboard, VscGraphLine } from 'react-icons/vsc';
import { LiaGasPumpSolid, LiaTractorSolid, LiaTruckPickupSolid } from 'react-icons/lia';
import { PaginaProp, Vacio } from '../../components/propiedades/comunes';
import { colorPorNivel } from '../../components/propiedades/equipos/TarjetaTanque';
import { CampoBusqueda } from '../../components/ui/CampoBusqueda';
import { ImagenAmpliable } from '../../components/ui/VisorArchivo';
import { usePropiedades } from '../../services/propiedades/usePropiedades';
import { esCombustible, esTanque } from '../../services/propiedades/store';
import { cant } from '../../components/propiedades/dominio/format';
import type { Equipo } from '../../components/propiedades/types';

type Vista = 'resumen' | 'bitacora' | 'plan' | 'rendimiento';

const BOTONES: { vista: Vista; texto: string; icono: React.ElementType }[] = [
  { vista: 'resumen', texto: 'Resumen', icono: VscDashboard },
  { vista: 'bitacora', texto: 'Bitácora', icono: VscBook },
  { vista: 'plan', texto: 'Plan', icono: VscCalendar },
  { vista: 'rendimiento', texto: 'Rendimiento', icono: VscGraphLine },
];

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

  const tanqueDe = (q: Equipo) => {
    if (!q.combustibleItemId) return { tipo: 'no_usa' as const };
    const ultima = p.e.cargas
      .filter((c) => c.equipoId === q.id)
      .sort((a, b) => b.fecha.localeCompare(a.fecha) || b.id - a.id)[0];
    const deCarga = ultima ? p.e.depositos.find((d) => d.id === ultima.depositoId) : undefined;
    const d =
      deCarga ??
      p.e.depositos
        .filter((x) => x.propiedadId === q.propiedadId && esTanque(p.e, x))
        .sort((a, b) => litrosDe(b.id) - litrosDe(a.id))[0];
    if (!d) return { tipo: 'sin_tanque' as const };
    const litros = litrosDe(d.id);
    const nivel = d.capacidadL ? Math.max(0, Math.min(1, litros / d.capacidadL)) : null;
    return { tipo: 'tanque' as const, d, litros, nivel };
  };

  return (
    <PaginaProp
      sinPropiedad
      titulo="Equipos 2"
      icono={LiaTractorSolid}
      meta={`${equipos.length} equipo${equipos.length === 1 ? '' : 's'}`}
    >
      {equipos.length === 0 ? (
        <div className="tarjeta">
          <Vacio icono={LiaTractorSolid} titulo="Sin equipos" />
        </div>
      ) : (
        <>
          <CampoBusqueda value={buscar} onChange={setBuscar} placeholder="Buscar equipo..." />
          {visibles.length === 0 && (
            <div className="tarjeta">
              <Vacio icono={LiaTractorSolid} titulo="Sin resultados" />
            </div>
          )}
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {visibles.map((q) => {
              const Icono = q.tipoActivo === 'VEHICULO' ? LiaTruckPickupSolid : LiaTractorSolid;
              const t = tanqueDe(q);
              const color = t.tipo === 'tanque' ? colorPorNivel(t.nivel) : '#9ca3af';
              return (
                <article key={q.id} className="tarjeta space-y-3 p-3" aria-label={q.nombre}>
                  <div className="flex items-center gap-3">
                    <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-primary/10 dark:bg-white/5">
                      {q.fotoUrl ? (
                        <ImagenAmpliable src={q.fotoUrl} alt={q.nombre} claseBoton="block h-full w-full" />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-primary/70 dark:text-white/50">
                          <Icono className="h-9 w-9" aria-hidden="true" />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <h2 className="truncate font-titulo text-lg font-extrabold leading-tight text-black dark:text-white">
                        {q.nombre}
                      </h2>
                      <span className="mt-1 inline-block rounded-full bg-primary px-2.5 py-0.5 text-xs font-extrabold tracking-wide text-white">
                        {q.codigo}
                      </span>
                    </div>
                  </div>

                  {t.tipo === 'tanque' ? (
                    <div className="flex items-center gap-2.5" title={`${cant(t.litros)} L`}>
                      <LiaGasPumpSolid className="h-5 w-5 shrink-0" style={{ color }} aria-hidden="true" />
                      <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-gray-200 dark:bg-white/10">
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${Math.round((t.nivel ?? 0) * 100)}%`, background: color }}
                        />
                      </div>
                      <span className="w-24 shrink-0 text-right text-sm font-extrabold text-black dark:text-white">
                        {t.nivel !== null ? `${Math.round(t.nivel * 100)} % · ` : ''}
                        {cant(t.litros)} L
                      </span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2.5 text-sm font-bold text-body-color dark:text-body-color-dark">
                      <LiaGasPumpSolid className="h-5 w-5 shrink-0 opacity-50" aria-hidden="true" />
                      {t.tipo === 'no_usa' ? 'Sin combustible' : 'Sin tanque'}
                    </div>
                  )}

                  <div className="grid grid-cols-4 gap-2">
                    {BOTONES.map((b) => {
                      const I = b.icono;
                      return (
                        <Link
                          key={b.vista}
                          to={`/admin/propiedades/equipos-2/${q.id}?vista=${b.vista}`}
                          className="flex h-16 flex-col items-center justify-center gap-1 rounded-xl bg-primary px-1 text-center text-xs font-bold leading-tight text-white transition-all hover:-translate-y-0.5 hover:shadow-md focus:outline-none focus-visible:ring-4 focus-visible:ring-primary/40 active:scale-95 dark:ring-1 dark:ring-white/20"
                        >
                          <I className="h-6 w-6" aria-hidden="true" />
                          {b.texto}
                        </Link>
                      );
                    })}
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

import React, { useEffect, useState } from 'react';
import { VscArrowRight, VscBeaker } from 'react-icons/vsc';
import { CenterTrials, MapaCenter, trialsService } from '../../services/trials/trials.service';
import { CapaLotes } from './CapasMapa';
import { USO } from './geometria';

/**
 * Vista previa del center para la pestaña "Trials" del Panel: la imagen del center con sus lotes
 * pintados por uso del suelo y el botón "Entrar a Trials".
 */
export const VistaPreviaTrials: React.FC<{ onEntrar: () => void }> = ({ onEntrar }) => {
  const [centers, setCenters] = useState<CenterTrials[]>([]);
  const [centerId, setCenterId] = useState<number | null>(null);
  const [mapa, setMapa] = useState<MapaCenter | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let vivo = true;
    trialsService
      .centers()
      .then((c) => {
        if (!vivo) return;
        setCenters(c);
        const primero = c.find((x) => x.imagen_url) ?? c[0];
        setCenterId(primero?.id ?? null);
        if (!primero) setCargando(false);
      })
      .catch((e) => {
        if (!vivo) return;
        setError(e?.response?.data?.message || 'No se pudo cargar Trials');
        setCargando(false);
      });
    return () => {
      vivo = false;
    };
  }, []);

  useEffect(() => {
    if (!centerId) return;
    let vivo = true;
    setCargando(true);
    trialsService
      .mapa(centerId)
      .then((m) => vivo && setMapa(m))
      .catch((e) => vivo && setError(e?.response?.data?.message || 'No se pudo cargar el center'))
      .finally(() => vivo && setCargando(false));
    return () => {
      vivo = false;
    };
  }, [centerId]);

  const center = mapa?.center ?? centers.find((c) => c.id === centerId) ?? null;
  const lotes = mapa?.lotes ?? [];
  const parcelas = lotes.reduce((a, l) => a + l.parcelas_total, 0);
  const ratio = center?.imagen_ancho && center?.imagen_alto ? center.imagen_ancho / center.imagen_alto : 16 / 9;

  return (
    <div className="mx-auto w-full max-w-3xl pb-6">
      {centers.length > 1 && (
        <div role="tablist" aria-label="Centers" className="mb-3 flex flex-wrap justify-center gap-2">
          {centers.map((c) => (
            <button
              key={c.id}
              type="button"
              role="tab"
              aria-selected={c.id === centerId}
              onClick={() => {
                setMapa(null);
                setCenterId(c.id);
              }}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${
                c.id === centerId ? 'bg-primary text-white dark:bg-white dark:text-primary' : 'bg-black/5 text-black/60 hover:bg-black/10 dark:bg-white/10 dark:text-white/70 dark:hover:bg-white/15'
              }`}
            >
              {c.nombre}
            </button>
          ))}
        </div>
      )}

      <div className="relative overflow-hidden rounded-3xl border border-stroke bg-gray-light shadow-two dark:border-white/10 dark:bg-black/30" style={{ aspectRatio: String(ratio), maxHeight: '58vh' }}>
        {center?.imagen_url ? (
          <>
            <img src={center.imagen_url} alt={`Vista aérea de ${center.nombre}`} className="absolute inset-0 h-full w-full object-fill" draggable={false} />
            <svg className="absolute inset-0 h-full w-full" viewBox="0 0 1 1" preserveAspectRatio="none">
              <CapaLotes lotes={lotes} capa="uso" estatico />
            </svg>
            <div aria-hidden className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/10 dark:from-black/70" />
            <div className="absolute inset-x-4 bottom-4 flex flex-wrap items-end justify-between gap-3">
              <div className="vidrio-fuerte px-4 py-2.5 !text-white !bg-black/40 !border-white/20">
                <p className="font-titulo text-base font-bold leading-tight">{center.nombre}</p>
                <p className="text-[11px] font-semibold text-white/75">
                  {lotes.length} lotes · {parcelas} parcelas
                </p>
              </div>
              <ul className="flex flex-wrap gap-2">
                {Object.values(USO).map((u) => (
                  <li key={u.etiqueta} className="flex items-center gap-1.5 rounded-full border border-white/20 bg-black/40 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-md">
                    <span className="h-2 w-2 rounded-full" style={{ background: u.color }} />
                    {u.etiqueta}
                  </li>
                ))}
              </ul>
            </div>
          </>
        ) : (
          <div className="flex h-full min-h-[240px] w-full flex-col items-center justify-center gap-2 p-6 text-center">
            <VscBeaker className="text-4xl text-primary/50 dark:text-white/40" />
            <p className="font-titulo text-sm font-bold text-black dark:text-white">{cargando ? 'Cargando el center…' : error || (center ? `${center.nombre} aún no tiene imagen` : 'Aún no hay centers para Trials')}</p>
            {!cargando && !error && <p className="text-xs text-black/55 dark:text-white/55">El administrador sube la imagen y traza los lotes desde Trials › Configuración.</p>}
          </div>
        )}
      </div>

      <div className="mt-5 flex flex-wrap justify-center gap-3">
        <button type="button" onClick={onEntrar} className="btn btn-lg btn-primary dark:bg-white dark:text-primary dark:hover:bg-white/90">
          Entrar a Trials <VscArrowRight />
        </button>
      </div>
    </div>
  );
};

import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { SEGMENTOS as TODOS, SegmentoKey, buildItems, usePanelData, Carrusel } from '../../components/panel';
import { useAuth } from '../../contexts/AuthContext';
import { VistaPreviaTrials } from '../../components/trials/VistaPreviaTrials';

// Qué permiso de módulo exige cada segmento del panel
const PERMISO_SEGMENTO: Record<SegmentoKey, string> = { activos: 'activos', lineas: 'lineas', vehiculos: 'vehiculos', trials: 'trials' };

/** Página 1: el usuario elige un módulo y ve un carrusel animado con sus elementos */
export const PanelPage: React.FC = () => {
  const navigate = useNavigate();
  const datos = usePanelData();
  const { tienePermiso } = useAuth();
  const SEGMENTOS = TODOS.filter((s) => (s.key === 'vehiculos' ? tienePermiso('vehiculos') || tienePermiso('vehiculos_info') : tienePermiso(PERMISO_SEGMENTO[s.key])));
  const [segmento, setSegmento] = useState<SegmentoKey>(SEGMENTOS[0]?.key ?? 'activos');

  useEffect(() => {
    document.title = 'Panel General';
  }, []);

  const seg = SEGMENTOS.find((s) => s.key === segmento) ?? SEGMENTOS[0];
  const conteo: Record<SegmentoKey, number | null> = {
    activos: datos.activos.length,
    lineas: datos.lineas.length,
    vehiculos: datos.vehiculos.length,
    trials: null,
  };

  const items = useMemo(() => buildItems(segmento, datos), [segmento, datos]);
  if (!seg) {
    return <p className="mx-auto max-w-6xl rounded-3xl border border-stroke bg-white p-8 text-center text-sm text-body-color shadow-two dark:border-stroke-dark dark:bg-dark">Tu usuario no tiene módulos del panel habilitados.</p>;
  }
  const entrar = () => navigate(segmento === 'trials' ? '/admin/trials' : `/admin/panel/${segmento}`);

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 font-fruitela">
      <div>
        <h1 className="font-titulo text-2xl font-bold text-black dark:text-white sm:text-3xl">¿Qué quieres revisar?</h1>
        <p className="mt-1 text-sm text-body-color dark:text-body-color-dark">Elige un módulo para explorarlo y gestionarlo.</p>
      </div>

      {datos.error && (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-400">
          {datos.error}
        </p>
      )}

      <section className="overflow-hidden rounded-3xl border border-stroke bg-white shadow-two dark:border-white/5 dark:bg-[#2C2C2C]">
        {/* Franja de módulos */}
        <div className="border-b border-dashed border-black/10 dark:border-white/10 px-2 pt-3">
          <div role="tablist" aria-label="Módulos" className="flex justify-start gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:justify-center">
            {SEGMENTOS.map((s) => {
              const sel = s.key === segmento;
              const total = conteo[s.key];
              return (
                <button
                  key={s.key}
                  type="button"
                  role="tab"
                  aria-selected={sel}
                  onClick={() => setSegmento(s.key)}
                  className={`relative shrink-0 whitespace-nowrap px-5 py-3.5 text-sm font-semibold transition-colors focus:outline-none focus-visible:text-black dark:focus-visible:text-white ${
                    sel ? 'text-primary dark:text-white' : 'text-black/50 hover:text-black/80 dark:text-white/50 dark:hover:text-white/80'
                  }`}
                >
                  {s.titulo}
                  <span className={`ml-1.5 text-[11px] ${sel ? 'text-primary/70 dark:text-white/70' : 'text-black/30 dark:text-white/30'}`}>{total == null ? '·' : total}</span>
                  {sel && <span className="absolute inset-x-3 top-0 h-0.5 rounded-full bg-primary dark:bg-white" />}
                </button>
              );
            })}
          </div>
        </div>

        <div className="px-2 pt-6 sm:px-6">
          <div className="mb-2 text-center">
            <h2 className="font-titulo text-lg font-bold text-black dark:text-white">{seg.titulo}</h2>
            <p className="text-xs text-black/55 dark:text-white/50">{seg.descripcion}</p>
          </div>

          {segmento === 'trials' ? (
            <VistaPreviaTrials key="trials" onEntrar={entrar} />
          ) : (
            <Carrusel
              key={segmento}
              items={items}
              icono={seg.icono}
              cargando={datos.cargando}
              etiquetaEntrar={`Entrar a ${seg.titulo}`}
              onEntrar={entrar}
              vacio="Aún no hay registros en este módulo"
            />
          )}
        </div>
      </section>
    </div>
  );
};

export default PanelPage;

import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { VscCalendar, VscMap, VscSettingsGear } from 'react-icons/vsc';
import { EncabezadoPagina } from '../../components/ui/EncabezadoPagina';
import { Campania, CenterTrials, trialsService } from '../../services/trials/trials.service';
import { EditorCenter } from '../../components/trials/EditorCenter';
import { CampaniasAdmin } from '../../components/trials/CampaniasAdmin';

type Pestana = 'centers' | 'campanias';

/** Configuración de Trials (administrador): imagen y lotes de cada center, fases por campaña y campañas */
export const TrialsConfiguracionPage: React.FC = () => {
  const [params, setParams] = useSearchParams();
  const [pestana, setPestana] = useState<Pestana>('centers');
  const [centers, setCenters] = useState<CenterTrials[]>([]);
  const [campanias, setCampanias] = useState<Campania[]>([]);
  const [centerId, setCenterId] = useState<number | null>(params.get('center') ? Number(params.get('center')) : null);
  const [campaniaId, setCampaniaId] = useState<number | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    document.title = 'Configuración de Trials';
  }, []);

  const cargar = useCallback(async () => {
    try {
      const [c, ca] = await Promise.all([trialsService.centers(), trialsService.campanias()]);
      setCenters(c);
      setCampanias(ca);
      setCenterId((actual) => (actual && c.some((x) => x.id === actual) ? actual : (c[0]?.id ?? null)));
      setCampaniaId((actual) => (actual && ca.some((x) => x.id === actual) ? actual : ((ca.find((x) => x.estado === 'ACTIVA') ?? ca[0])?.id ?? null)));
      setError('');
    } catch (e: any) {
      setError(e?.response?.data?.message || e?.message || 'No se pudo cargar la configuración');
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const center = centers.find((c) => c.id === centerId) ?? null;

  return (
    <div className="space-y-5 font-fruitela">
      <EncabezadoPagina
        titulo="Configuración de Trials"
        descripcion="Imagen del center, lotes con sus franjas y columnas, fases por campaña y campañas."
        icono={VscSettingsGear}
        regresarA="/admin/trials"
      />

      <div role="tablist" aria-label="Secciones" className="flex flex-wrap items-center gap-2">
        {([
          { k: 'centers', t: 'Centers, lotes y fases', i: VscMap },
          { k: 'campanias', t: 'Campañas', i: VscCalendar },
        ] as const).map((p) => (
          <button
            key={p.k}
            type="button"
            role="tab"
            aria-selected={pestana === p.k}
            onClick={() => setPestana(p.k)}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold transition-colors ${
              pestana === p.k ? 'bg-primary text-white dark:bg-white dark:text-primary' : 'bg-white text-black/60 shadow-sm hover:text-black dark:bg-white/10 dark:text-white/70 dark:hover:text-white'
            }`}
          >
            <p.i /> {p.t}
          </button>
        ))}
        {pestana === 'centers' && centers.length > 1 && (
          <select
            aria-label="Center"
            className="campo campo-sm !w-auto"
            value={centerId ?? ''}
            onChange={(e) => {
              const id = Number(e.target.value);
              setCenterId(id);
              setParams({ center: String(id) }, { replace: true });
            }}
          >
            {centers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nombre}
              </option>
            ))}
          </select>
        )}
      </div>

      {error && <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-400">{error}</p>}

      {cargando ? (
        <p className="text-sm text-body-color dark:text-body-color-dark">Cargando…</p>
      ) : pestana === 'campanias' ? (
        <CampaniasAdmin campanias={campanias} onCambio={cargar} />
      ) : !center ? (
        <p className="tarjeta p-8 text-center text-sm text-body-color dark:text-body-color-dark">No hay centers. Crea un lugar de tipo CENTER en Gestión › Lugares.</p>
      ) : campanias.length === 0 ? (
        <p className="tarjeta p-8 text-center text-sm text-body-color dark:text-body-color-dark">Primero crea una campaña en la pestaña “Campañas”: las fases de cada lote se definen por campaña.</p>
      ) : (
        <EditorCenter center={center} campanias={campanias} campaniaId={campaniaId} onCampania={setCampaniaId} onImagen={cargar} />
      )}
    </div>
  );
};

export default TrialsConfiguracionPage;

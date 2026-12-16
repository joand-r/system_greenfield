import React, { CSSProperties, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { VscChevronRight, VscEye, VscEyeClosed, VscSettingsGear } from 'react-icons/vsc';
import { BotonRegresar } from '../../components/ui/BotonRegresar';
import { useAuth } from '../../contexts/AuthContext';
import { useLayout } from '../../layouts/LayoutContext';
import { Campania, CenterTrials, Lote, MapaCenter, trialsService } from '../../services/trials/trials.service';
import { VisorMapa, VisorMapaRef, ControlesZoom } from '../../components/trials/VisorMapa';
import { CapaLotes, CapaMapa, EtiquetasMapa } from '../../components/trials/CapasMapa';
import { Caja, Celda, USO, cajaDe } from '../../components/trials/geometria';
import { TarjetaResumen } from '../../components/trials/Tarjetas';
import { BotonLibre, BotonVidrio } from '../../components/ui/Controles';

const CAPAS: { key: CapaMapa; etiqueta: string }[] = [
  { key: 'lotes', etiqueta: 'Lotes' },
  { key: 'uso', etiqueta: 'Uso del suelo' },
];

const MARGEN_SM = { l: 16, r: 16, t: 84, b: 16 };
const REM = 16;
const ANCHO_TARJETAS = 320;

/** Mapa del center: la imagen con sus lotes; al tocar un lote o una parcela se ven sus datos */
export const TrialsInicioPage: React.FC = () => {
  const { tienePermiso } = useAuth();
  const [params, setParams] = useSearchParams();
  const visor = useRef<VisorMapaRef>(null);

  const [campanias, setCampanias] = useState<Campania[]>([]);
  const [centers, setCenters] = useState<CenterTrials[]>([]);
  const [centerId, setCenterId] = useState<number | null>(params.get('center') ? Number(params.get('center')) : null);
  const [campaniaId, setCampaniaId] = useState<number | null>(null);
  const [mapa, setMapa] = useState<MapaCenter | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  const [capa, setCapa] = useState<CapaMapa>('lotes');
  const [loteId, setLoteId] = useState<number | null>(null);
  const [hoverId, setHoverId] = useState<number | null>(null);
  const [parcelaSel, setParcelaSel] = useState<string | null>(null);

  useEffect(() => {
    document.title = 'Trials';
  }, []);

  // Catálogos iniciales
  useEffect(() => {
    let vivo = true;
    Promise.all([trialsService.centers(), trialsService.campanias()])
      .then(([c, ca]) => {
        if (!vivo) return;
        setCenters(c);
        setCampanias(ca);
        setCenterId((actual) => actual ?? (c.find((x) => x.imagen_url) ?? c[0])?.id ?? null);
        if (!c.length) setCargando(false);
      })
      .catch((e) => {
        if (!vivo) return;
        setError(e?.response?.data?.message || e?.message || 'No se pudo cargar Trials');
        setCargando(false);
      });
    return () => {
      vivo = false;
    };
  }, []);

  // Mapa del center (y de la campaña elegida)
  useEffect(() => {
    if (!centerId) return;
    let vivo = true;
    setCargando(true);
    trialsService
      .mapa(centerId, campaniaId)
      .then((m) => {
        if (!vivo) return;
        setMapa(m);
        setCampaniaId((c) => c ?? m.campania_id);
        setError('');
      })
      .catch((e) => vivo && setError(e?.response?.data?.message || e?.message || 'No se pudo cargar el mapa'))
      .finally(() => vivo && setCargando(false));
    return () => {
      vivo = false;
    };
  }, [centerId, campaniaId]);

  const lote: Lote | null = useMemo(() => mapa?.lotes.find((l) => l.id === loteId) ?? null, [mapa, loteId]);

  // Pantalla completa: el mapa llena todo y el menú, Regresar y las tarjetas flotan encima
  const { dock, inmersivo, espacioRem, altoRem } = useLayout();
  const [tarjetas, setTarjetas] = useState(true);
  const mostrarTarjetas = tarjetas || !inmersivo;
  // El menú (padre + lista del módulo) flota a la izquierda; su ancho cambia al contraerlo
  const insL = (dock === 'left' ? espacioRem : 0) * REM + 16;
  const insR = (dock === 'right' ? espacioRem : 0) * REM + 16;
  const insT = (dock === 'top' ? altoRem : 0) * REM;
  const anchoDer = mostrarTarjetas ? ANCHO_TARJETAS + 16 : 0;
  const MARGEN_FULL = useMemo(
    () => ({ l: insL, r: insR + anchoDer + 64, t: insT + 112, b: mostrarTarjetas ? 200 : 24 }),
    [insL, insR, insT, anchoDer, mostrarTarjetas],
  );
  const margen = useCallback(() => (inmersivo ? MARGEN_FULL : MARGEN_SM), [inmersivo, MARGEN_FULL]);
  // El menú flotante tapa un borde de la imagen: ahí la imagen puede retirarse un poco para que se vea todo lo importante
  const holgura = useMemo(
    () => (inmersivo ? { l: dock === 'left' ? Math.round(espacioRem * REM * 0.8) : 0, r: dock === 'right' ? Math.round(espacioRem * REM * 0.8) : 0, t: dock === 'top' ? 76 : 0 } : undefined),
    [inmersivo, dock, espacioRem],
  );
  // Vista general = encuadrar todos los lotes del center
  const cajaLotes: Caja | null = useMemo(() => {
    const ls = mapa?.lotes ?? [];
    if (!ls.length) return null;
    const cajas = ls.map((l) => cajaDe(l.contorno));
    return { x0: Math.min(...cajas.map((c) => c.x0)), y0: Math.min(...cajas.map((c) => c.y0)), x1: Math.max(...cajas.map((c) => c.x1)), y1: Math.max(...cajas.map((c) => c.y1)) };
  }, [mapa]);

  const verCenter = useCallback(() => {
    setLoteId(null);
    setParcelaSel(null);
    visor.current?.ajustar(cajaLotes, cajaLotes ? margen() : undefined, 3);
  }, [cajaLotes, margen]);

  // Al cargar el mapa (o cambiar los márgenes) se encuadran los lotes, a menos que haya un lote abierto
  useEffect(() => {
    if (!mapa || loteId) return;
    const t = setTimeout(() => visor.current?.ajustar(cajaLotes, cajaLotes ? margen() : undefined, 3), 60);
    return () => clearTimeout(t);
  }, [mapa, cajaLotes, margen]); // eslint-disable-line react-hooks/exhaustive-deps

  const elegirLote = useCallback(
    (l: Lote) => {
      setLoteId(l.id);
      setParcelaSel(null);
      visor.current?.ajustar(cajaDe(l.contorno), margen(), 8);
    },
    [margen],
  );

  const elegirParcela = useCallback(
    (c: Celda) => {
      setParcelaSel(c.codigo);
      visor.current?.ajustar({ x0: c.x, y0: c.y, x1: c.x + c.w, y1: c.y + c.h }, { ...margen(), l: Math.max(80, margen().l) }, 14);
    },
    [margen],
  );

  // Esc: sube un nivel (parcela → lote → center)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (parcelaSel && lote) {
        setParcelaSel(null);
        visor.current?.ajustar(cajaDe(lote.contorno), margen(), 8);
      } else if (loteId) verCenter();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [parcelaSel, lote, loteId, margen, verCenter]);

  const cambiarCenter = (id: number) => {
    setCenterId(id);
    setMapa(null);
    setLoteId(null);
    setParcelaSel(null);
    setParams(id ? { center: String(id) } : {}, { replace: true });
  };

  const center = mapa?.center ?? centers.find((c) => c.id === centerId) ?? null;
  const puedeConfigurar = tienePermiso('trials_config');
  const sinImagen = !cargando && center && !center.imagen_url;

  // Posiciones: a pantalla completa cada pieza flota con su margen; en pantallas chicas se apilan
  const estCabecera: CSSProperties | undefined = inmersivo ? { left: insL, right: insR + anchoDer + 64, top: insT + 76 } : undefined;
  const estDerecha: CSSProperties | undefined = inmersivo ? { right: insR, top: insT + 16, bottom: 16 } : undefined;
  const estLeyenda: CSSProperties | undefined = inmersivo ? { left: insL, bottom: mostrarTarjetas ? 200 : 16 } : undefined;
  const estControles: CSSProperties | undefined = inmersivo ? { right: insR + anchoDer, top: '50%', transform: 'translateY(-50%)' } : undefined;

  return (
    <div className={inmersivo ? 'absolute inset-0 font-fruitela' : 'font-fruitela'}>
      <BotonRegresar a="/admin/panel" destino="el Panel" />

      <div className={inmersivo ? 'absolute inset-0' : 'mt-3 flex flex-col gap-3'}>
        {/* ── Mapa ── */}
        <div className={inmersivo ? 'absolute inset-0 overflow-hidden' : 'relative h-[62vh] min-h-[420px] overflow-hidden rounded-3xl border border-white/60 shadow-two dark:border-white/10'}>
          {center?.imagen_url && center.imagen_ancho && center.imagen_alto ? (
            <VisorMapa
              ref={visor}
              src={center.imagen_url}
              ancho={center.imagen_ancho}
              alto={center.imagen_alto}
              ajuste="cubrir"
              holgura={holgura}
              className="h-full w-full"
              onClickFondo={() => loteId && verCenter()}
              mundo={
                mapa && (
                  <CapaLotes
                    lotes={mapa.lotes}
                    capa={capa}
                    seleccionadoId={loteId}
                    hoverId={hoverId}
                    onSelect={elegirLote}
                    onHover={setHoverId}
                    parcelaSel={parcelaSel}
                    onParcela={elegirParcela}
                  />
                )
              }
              pantalla={(v) =>
                mapa && (
                  <EtiquetasMapa
                    v={v}
                    lotes={mapa.lotes}
                    seleccionadoId={loteId}
                    parcelaSel={parcelaSel}
                  />
                )
              }
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-primary/15 via-white/40 to-primary/5 p-6 dark:from-primary/40 dark:via-black/40 dark:to-black/60">
              <div className="vidrio-fuerte max-w-md p-6 text-center">
                {cargando ? (
                  <p className="text-sm font-semibold">Cargando el mapa…</p>
                ) : error ? (
                  <p className="text-sm font-semibold text-red-600 dark:text-red-400">{error}</p>
                ) : (
                  <>
                    <p className="font-titulo text-lg font-bold">{center ? `${center.nombre} aún no tiene imagen` : 'No hay centers registrados'}</p>
                    <p className="vidrio-suave mt-1 text-xs font-semibold">
                      {center ? 'El administrador sube una imagen del center (una sola, para siempre) y traza sus lotes sobre ella.' : 'Crea un lugar de tipo CENTER en Gestión › Lugares.'}
                    </p>
                    {puedeConfigurar && center && (
                      <Link to={`/admin/trials/configuracion?center=${center.id}`} className="btn btn-md btn-primary mt-4">
                        <VscSettingsGear /> Configurar el center
                      </Link>
                    )}
                  </>
                )}
              </div>
            </div>
          )}

          {/* Cabecera flotante: ruta, center, campaña y capas */}
          <div className={`pointer-events-none flex flex-col gap-2 ${inmersivo ? 'absolute' : 'absolute left-4 right-4 top-4'}`} style={estCabecera}>
            <div className="pointer-events-auto flex flex-wrap items-center gap-2">
              <nav aria-label="Nivel del mapa" className="vidrio flex items-center gap-1 px-3 py-1.5 text-xs font-bold">
                <BotonLibre type="button" onClick={verCenter} className={loteId ? 'hover:underline' : 'cursor-default'}>
                  {center?.nombre ?? 'Center'}
                </BotonLibre>
                {lote && (
                  <>
                    <VscChevronRight className="vidrio-suave" />
                    <BotonLibre type="button" onClick={() => elegirLote(lote)} className={parcelaSel ? 'hover:underline' : 'cursor-default'}>
                      Lote {lote.numero}
                    </BotonLibre>
                  </>
                )}
                {parcelaSel && (
                  <>
                    <VscChevronRight className="vidrio-suave" />
                    <span>{parcelaSel}</span>
                  </>
                )}
              </nav>
              {centers.length > 1 && (
                <select aria-label="Center" value={centerId ?? ''} onChange={(e) => cambiarCenter(Number(e.target.value))} className="vidrio-campo !w-auto !rounded-full !py-1.5">
                  {centers.map((c) => (
                    <option key={c.id} value={c.id} className="text-black">
                      {c.nombre}
                    </option>
                  ))}
                </select>
              )}
              <select aria-label="Campaña" value={campaniaId ?? ''} onChange={(e) => setCampaniaId(Number(e.target.value))} className="vidrio-campo !w-auto !rounded-full !py-1.5">
                {campanias.map((c) => (
                  <option key={c.id} value={c.id} className="text-black">
                    {c.nombre}
                    {c.estado === 'ACTIVA' ? ' · activa' : ''}
                  </option>
                ))}
              </select>
              {puedeConfigurar && center && (
                <Link to={`/admin/trials/configuracion?center=${center.id}`} className="vidrio-chip" title="Imagen, lotes, fases y campañas">
                  <VscSettingsGear /> Configurar
                </Link>
              )}
            </div>
            <div className="pointer-events-auto flex flex-wrap gap-2">
              {CAPAS.map((c) => (
                <BotonVidrio activo={capa === c.key} key={c.key} type="button" onClick={() => setCapa(c.key)}>
                  {c.etiqueta}
                </BotonVidrio>
              ))}
            </div>
          </div>

          {/* Leyenda de la capa */}
          {mapa && mapa.lotes.length > 0 && capa === 'uso' && (
            <div className={`pointer-events-none absolute hidden sm:block ${inmersivo ? '' : 'bottom-4 left-4'}`} style={estLeyenda}>
              <Leyenda />
            </div>
          )}

          {/* Zoom, vista general, pantalla completa y tarjetas: juntos, a un lado del mapa */}
          {center?.imagen_url && (
            <div className={`absolute flex flex-col items-end gap-2 ${inmersivo ? '' : 'bottom-4 right-4'}`} style={estControles}>
              <ControlesZoom visor={visor} onReset={verCenter} pantallaCompleta={inmersivo} />
              {inmersivo && (
                <BotonLibre
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={() => setTarjetas((t) => !t)}
                  title={tarjetas ? 'Ocultar tarjetas' : 'Mostrar tarjetas'}
                  aria-label={tarjetas ? 'Ocultar tarjetas' : 'Mostrar tarjetas'}
                  className="vidrio flex h-9 w-9 items-center justify-center text-base text-black/70 hover:bg-white/60 dark:text-white/70 dark:hover:bg-white/10"
                >
                  {tarjetas ? <VscEyeClosed /> : <VscEye />}
                </BotonLibre>
              )}
            </div>
          )}

          {mapa && mapa.lotes.length === 0 && center?.imagen_url && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-6">
              <div className="vidrio-fuerte pointer-events-auto max-w-sm p-5 text-center">
                <p className="font-titulo text-base font-bold">Este center aún no tiene lotes</p>
                <p className="vidrio-suave mt-1 text-xs font-semibold">El administrador los traza sobre la imagen: cada lote se divide en franjas y columnas (parcelas).</p>
                {puedeConfigurar && (
                  <Link to={`/admin/trials/configuracion?center=${center.id}`} className="btn btn-md btn-primary mt-3">
                    Trazar lotes
                  </Link>
                )}
              </div>
            </div>
          )}
        </div>

        {/* ── Tarjetas de datos (vidrio) ── */}
        {center && !sinImagen && mostrarTarjetas && (
          <>
            <div
              className={
                inmersivo
                  ? 'pointer-events-none absolute flex flex-col gap-3 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden [&>*]:pointer-events-auto'
                  : 'grid gap-3 sm:grid-cols-2'
              }
              style={inmersivo ? { ...estDerecha, width: ANCHO_TARJETAS } : undefined}
            >
              <TarjetaResumen center={center} lote={lote} lotes={mapa?.lotes ?? []} codigoParcela={parcelaSel} />
            </div>
          </>
        )}
      </div>
    </div>
  );
};

const Leyenda: React.FC = () => (
  <ul className="vidrio space-y-1 px-3 py-2 text-[11px] font-bold">
    {Object.values(USO).map((u) => (
      <li key={u.etiqueta} className="flex items-center gap-2">
        <span className="h-2.5 w-2.5 rounded-sm border border-black/20" style={{ background: u.color }} />
        <span className="max-w-[10rem] truncate">{u.etiqueta}</span>
      </li>
    ))}
  </ul>
);

export default TrialsInicioPage;

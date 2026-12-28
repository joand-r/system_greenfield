import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { VscCloudUpload, VscAdd, VscTrash, VscCheck, VscClose, VscEdit, VscDebugRestart } from 'react-icons/vsc';
import { useToast } from '../../contexts/ToastContext';
import { compressImage } from '../../utils/image';
import {
  Campania,
  CenterTrials,
  Fase,
  FaseForm,
  Lote,
  LoteForm,
  MapaCenter,
  UsoFase,
  trialsService,
} from '../../services/trials/trials.service';
import { VisorMapa, VisorMapaRef, ControlesZoom } from './VisorMapa';
import { CapaLotes } from './CapasMapa';
import { Punto, USO, cajaDe } from './geometria';

import { Boton, BotonIcono } from '../ui/Boton';
import { BotonVidrio, BotonTarjeta, BotonLink, BotonLibre } from '../ui/Controles';
import { mensajeError } from '../../utils/errores';

interface Borrador {
  id: number | null;
  numero: number;
  nombre: string;
  n_franjas: number;
  n_columnas: number;
  eje: 'X' | 'Y';
  superficie: string;
  estado: 'ACTIVO' | 'INACTIVO';
  contorno: number[][];
}

const deLote = (l: Lote): Borrador => ({
  id: l.id,
  numero: l.numero,
  nombre: l.nombre || '',
  n_franjas: l.n_franjas,
  n_columnas: l.n_columnas,
  eje: l.eje_franjas,
  superficie: l.superficie_ha != null ? String(l.superficie_ha) : '',
  estado: l.estado,
  contorno: l.contorno,
});

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

const Etiqueta: React.FC<{ texto: string; children: React.ReactNode; ayuda?: string }> = ({
  texto,
  children,
  ayuda,
}) => (
  <label className="block">
    <span className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-black/60 dark:text-white/60">
      {texto}
    </span>
    {children}
    {ayuda && <span className="mt-1 block text-[11px] text-body-color dark:text-body-color-dark">{ayuda}</span>}
  </label>
);

interface Props {
  center: CenterTrials;
  campanias: Campania[];
  campaniaId: number | null;
  onCampania: (id: number) => void;
  onImagen: () => void;
}

export const EditorCenter: React.FC<Props> = ({ center, campanias, campaniaId, onCampania, onImagen }) => {
  const toast = useToast();
  const visor = useRef<VisorMapaRef>(null);
  const archivo = useRef<HTMLInputElement>(null);
  const [mapa, setMapa] = useState<MapaCenter | null>(null);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [subiendo, setSubiendo] = useState(false);
  const [borrador, setBorrador] = useState<Borrador | null>(null);
  const [dibujo, setDibujo] = useState<{ tipo: 'rect' | 'poli'; puntos: Punto[] } | null>(null);
  const [cursor, setCursor] = useState<Punto | null>(null);

  const recargar = useCallback(
    async (seleccionar?: number | null) => {
      try {
        const m = await trialsService.mapa(center.id, campaniaId);
        setMapa(m);
        if (seleccionar) {
          const l = m.lotes.find((x) => x.id === seleccionar);
          if (l) setBorrador(deLote(l));
        } else {
          setBorrador((b) => (b?.id ? (m.lotes.find((x) => x.id === b.id) ? b : null) : b));
        }
      } catch (e) {
        toast.error('No se pudo cargar el center', mensajeError(e, 'Inténtalo de nuevo'));
      } finally {
        setCargando(false);
      }
    },
    [center.id, campaniaId, toast],
  );

  useEffect(() => {
    setBorrador(null);
    setDibujo(null);
    setCargando(true);
    recargar();
  }, [center.id, campaniaId]);

  const loteActual = mapa?.lotes.find((l) => l.id === borrador?.id) ?? null;

  const lotesVista: Lote[] = useMemo(() => {
    const base = mapa?.lotes ?? [];
    if (!borrador || borrador.contorno.length < 3) return base;
    const vivo: Lote = {
      ...(loteActual ?? { id: -1, center_id: center.id, fases: [], parcelas_total: 0, superficie_ha: null }),
      id: borrador.id ?? -1,
      numero: borrador.numero,
      nombre: borrador.nombre || null,
      n_franjas: Math.max(1, borrador.n_franjas || 1),
      n_columnas: Math.min(26, Math.max(1, borrador.n_columnas || 1)),
      eje_franjas: borrador.eje,
      contorno: borrador.contorno,
      estado: borrador.estado,
    } as Lote;
    return borrador.id ? base.map((l) => (l.id === borrador.id ? vivo : l)) : [...base, vivo];
  }, [mapa, borrador, loteActual, center.id]);

  const subirImagen = async (f: File | undefined) => {
    if (!f) return;
    setSubiendo(true);
    try {
      const img = await compressImage(f, 4000, 4000, 0.85);
      await trialsService.subirImagen(center.id, img);
      toast.success('Imagen del center actualizada');
      onImagen();
    } catch (e) {
      toast.error('No se pudo subir la imagen', mensajeError(e, 'Usa una imagen PNG, JPG o WEBP'));
    } finally {
      setSubiendo(false);
      if (archivo.current) archivo.current.value = '';
    }
  };

  const nuevoLote = () => {
    const numero = Math.max(0, ...(mapa?.lotes.map((l) => l.numero) ?? [])) + 1;
    setBorrador({
      id: null,
      numero,
      nombre: '',
      n_franjas: 10,
      n_columnas: 4,
      eje: 'X',
      superficie: '',
      estado: 'ACTIVO',
      contorno: [],
    });
    setDibujo({ tipo: 'poli', puntos: [] });
  };

  const terminarDibujo = (puntos: number[][]) => {
    setBorrador((b) => (b ? { ...b, contorno: puntos } : b));
    setDibujo(null);
    setCursor(null);
  };

  const clicFondo = (p: Punto) => {
    if (!dibujo) return;
    const q: Punto = [clamp01(p[0]), clamp01(p[1])];
    if (dibujo.tipo === 'rect') {
      if (dibujo.puntos.length === 0) return setDibujo({ ...dibujo, puntos: [q] });
      const [a] = dibujo.puntos;
      if (Math.abs(a[0] - q[0]) < 0.003 || Math.abs(a[1] - q[1]) < 0.003) return;
      const [x0, x1] = [Math.min(a[0], q[0]), Math.max(a[0], q[0])];
      const [y0, y1] = [Math.min(a[1], q[1]), Math.max(a[1], q[1])];
      return terminarDibujo([
        [x0, y0],
        [x1, y0],
        [x1, y1],
        [x0, y1],
      ]);
    }
    if (dibujo.puntos.length >= 3 && Math.hypot(q[0] - dibujo.puntos[0][0], q[1] - dibujo.puntos[0][1]) < 0.015)
      return terminarDibujo(dibujo.puntos);
    setDibujo({ ...dibujo, puntos: [...dibujo.puntos, q] });
  };

  const redibujar = () => setDibujo({ tipo: 'poli', puntos: [] });

  const moverVertice = (i: number, p: Punto) =>
    setBorrador((b) =>
      b ? { ...b, contorno: b.contorno.map((q, j) => (j === i ? [clamp01(p[0]), clamp01(p[1])] : q)) } : b,
    );
  const insertarVertice = (i: number) =>
    setBorrador((b) => {
      if (!b) return b;
      const a = b.contorno[i];
      const c = b.contorno[(i + 1) % b.contorno.length];
      const nuevo = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2];
      return { ...b, contorno: [...b.contorno.slice(0, i + 1), nuevo, ...b.contorno.slice(i + 1)] };
    });
  const quitarVertice = (i: number) =>
    setBorrador((b) => (b && b.contorno.length > 3 ? { ...b, contorno: b.contorno.filter((_, j) => j !== i) } : b));

  const cancelar = () => {
    setDibujo(null);
    setCursor(null);
    if (borrador && !borrador.id) setBorrador(null);
  };

  const guardar = async () => {
    if (!borrador) return;
    if (borrador.contorno.length < 3) return toast.error('Falta trazar el lote', 'Dibuja su contorno sobre la imagen');
    const f: LoteForm = {
      numero: Number(borrador.numero),
      nombre: borrador.nombre.trim() || null,
      n_franjas: Number(borrador.n_franjas),
      n_columnas: Number(borrador.n_columnas),
      eje_franjas: borrador.eje,
      contorno: borrador.contorno.map((p) => [Number(p[0].toFixed(5)), Number(p[1].toFixed(5))]),
      superficie_ha: borrador.superficie === '' ? null : Number(borrador.superficie),
      estado: borrador.estado,
    };
    setGuardando(true);
    try {
      const r = borrador.id
        ? await trialsService.actualizarLote(borrador.id, f)
        : await trialsService.crearLote(center.id, f);
      toast.success(
        borrador.id ? 'Lote actualizado' : 'Lote creado',
        `Lote ${f.numero}: ${f.n_franjas * (f.n_columnas || 4)} parcelas`,
      );
      await recargar(r?.id ?? borrador.id);
    } catch (e) {
      toast.error('No se pudo guardar el lote', mensajeError(e, 'Revisa los datos'));
    } finally {
      setGuardando(false);
    }
  };

  const eliminar = async () => {
    if (!borrador?.id) return;
    if (
      !window.confirm(`¿Eliminar el lote ${borrador.numero} con todas sus parcelas y fases? Esto no se puede deshacer.`)
    )
      return;
    try {
      await trialsService.eliminarLote(borrador.id);
      toast.success('Lote eliminado');
      setBorrador(null);
      await recargar();
    } catch (e) {
      toast.error('No se pudo eliminar', mensajeError(e, 'Intenta de nuevo'));
    }
  };

  const elegirLote = (l: Lote) => {
    if (dibujo) return;
    setBorrador(deLote(l));
    visor.current?.ajustar(cajaDe(l.contorno), { l: 40, r: 40, t: 60, b: 40 }, 6);
  };

  const set = <K extends keyof Borrador>(k: K, v: Borrador[K]) => setBorrador((b) => (b ? { ...b, [k]: v } : b));
  const puedeGuardar = !!borrador && !dibujo && borrador.contorno.length >= 3;

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={archivo}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={(e) => subirImagen(e.target.files?.[0])}
          />
          <Boton type="button" variante="secondary" cargando={subiendo} onClick={() => archivo.current?.click()}>
            <VscCloudUpload />{' '}
            {subiendo ? 'Subiendo…' : center.imagen_url ? 'Cambiar imagen' : 'Subir imagen del center'}
          </Boton>
          {center.imagen_url && (
            <Boton type="button" disabled={!!dibujo || !mapa} onClick={nuevoLote}>
              <VscAdd /> Nuevo lote
            </Boton>
          )}
          <select
            aria-label="Campaña"
            className="campo campo-sm !w-auto"
            value={campaniaId ?? ''}
            onChange={(e) => onCampania(Number(e.target.value))}
          >
            {campanias.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nombre}
                {c.estado === 'ACTIVA' ? ' · activa' : ''}
              </option>
            ))}
          </select>
          <span className="text-[11px] text-body-color dark:text-body-color-dark">
            Las fases se definen por campaña.
          </span>
        </div>

        {!center.imagen_url ? (
          <div className="tarjeta flex min-h-[320px] flex-col items-center justify-center gap-2 p-8 text-center">
            <VscCloudUpload className="text-4xl text-primary/60 dark:text-white/50" />
            <p className="font-titulo text-base font-bold text-black dark:text-white">
              {center.nombre} aún no tiene imagen
            </p>
            <p className="max-w-sm text-xs text-body-color dark:text-body-color-dark">
              Sube una vista aérea del center (idealmente de 4000 px de ancho o más y sin etiquetas encima). Es la
              imagen de este center para siempre; luego trazas los lotes sobre ella.
            </p>
          </div>
        ) : (
          <div className="relative h-[calc(100vh-17rem)] min-h-[460px] overflow-hidden rounded-3xl border border-stroke shadow-two dark:border-white/10">
            <VisorMapa
              ref={visor}
              src={center.imagen_url}
              ancho={center.imagen_ancho || 1600}
              alto={center.imagen_alto || 1000}
              className="h-full w-full"
              velo={false}
              cursor={dibujo ? 'crosshair' : undefined}
              onClickFondo={clicFondo}
              onMover={dibujo ? setCursor : undefined}
              margenBase={{ l: 8, r: 8, t: 8, b: 8 }}
              mundo={
                <>
                  <CapaLotes
                    lotes={lotesVista}
                    capa="uso"
                    seleccionadoId={borrador ? (borrador.id ?? -1) : null}
                    onSelect={elegirLote}
                    estatico={!!dibujo}
                  />
                  {dibujo && dibujo.puntos.length > 0 && <Trazo dibujo={dibujo} cursor={cursor} />}
                </>
              }
              pantalla={(v) => (
                <>
                  {dibujo?.puntos.map((p, i) => (
                    <span
                      key={i}
                      className="absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-primary shadow"
                      style={{ left: v.tx + p[0] * v.bw * v.k, top: v.ty + p[1] * v.bh * v.k }}
                    />
                  ))}
                  {borrador && !dibujo && borrador.contorno.length >= 3 && (
                    <Manijas
                      v={v}
                      contorno={borrador.contorno}
                      onMover={moverVertice}
                      onInsertar={insertarVertice}
                      onQuitar={quitarVertice}
                    />
                  )}
                  {lotesVista.map((l) => {
                    const xs = l.contorno.map((p) => p[0]);
                    const ys = l.contorno.map((p) => p[1]);
                    const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
                    const cy = (Math.min(...ys) + Math.max(...ys)) / 2;
                    return (
                      <span
                        key={l.id}
                        className="absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full border border-white/70 bg-black/55 px-2 py-0.5 text-[11px] font-bold text-white backdrop-blur-sm"
                        style={{ left: v.tx + cx * v.bw * v.k, top: v.ty + cy * v.bh * v.k }}
                      >
                        {l.id === -1 ? 'Nuevo' : `Lote ${l.numero}`}
                      </span>
                    );
                  })}
                </>
              )}
            />
            <div className="absolute bottom-3 left-3">
              <ControlesZoom visor={visor} onReset={() => visor.current?.ajustar(null)} />
            </div>
            {dibujo && (
              <div className="pointer-events-none absolute inset-x-0 top-3 flex justify-center px-3">
                <div className="vidrio-fuerte pointer-events-auto flex flex-wrap items-center gap-2 px-3 py-2 text-xs font-bold">
                  <span>
                    {dibujo.tipo === 'rect'
                      ? dibujo.puntos.length === 0
                        ? 'Toca una esquina del lote'
                        : 'Toca la esquina opuesta'
                      : dibujo.puntos.length < 3
                        ? `Toca los vértices (${dibujo.puntos.length})`
                        : 'Toca el primer punto o "Cerrar" para terminar'}
                  </span>
                  <BotonVidrio
                    activo={dibujo.tipo === 'poli'}
                    className="!py-1"
                    type="button"
                    onClick={() => setDibujo({ tipo: 'poli', puntos: [] })}
                  >
                    Forma libre
                  </BotonVidrio>
                  <BotonVidrio
                    activo={dibujo.tipo === 'rect'}
                    className="!py-1"
                    type="button"
                    onClick={() => setDibujo({ tipo: 'rect', puntos: [] })}
                  >
                    Rectángulo
                  </BotonVidrio>
                  {dibujo.tipo === 'poli' && dibujo.puntos.length > 0 && (
                    <BotonVidrio
                      className="!py-1"
                      type="button"
                      onClick={() => setDibujo({ ...dibujo, puntos: dibujo.puntos.slice(0, -1) })}
                    >
                      <VscDebugRestart /> Deshacer
                    </BotonVidrio>
                  )}
                  {dibujo.tipo === 'poli' && dibujo.puntos.length >= 3 && (
                    <BotonVidrio
                      className="vidrio-chip-activo !py-1"
                      type="button"
                      onClick={() => terminarDibujo(dibujo.puntos)}
                    >
                      <VscCheck /> Cerrar
                    </BotonVidrio>
                  )}
                  <BotonVidrio className="!py-1" type="button" onClick={cancelar}>
                    <VscClose /> Cancelar
                  </BotonVidrio>
                </div>
              </div>
            )}
            {cargando && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/20 text-sm font-bold text-white">
                Cargando…
              </div>
            )}
          </div>
        )}
      </div>

      <aside className="space-y-4">
        {!borrador ? (
          <section className="tarjeta p-5">
            <h3 className="font-titulo text-sm font-bold text-black dark:text-white">Lotes del center</h3>
            {mapa && mapa.lotes.length > 0 ? (
              <ul className="mt-3 space-y-2">
                {mapa.lotes.map((l) => (
                  <li key={l.id}>
                    <BotonTarjeta
                      variante="tarjeta"
                      className="flex items-center justify-between gap-3 !rounded-xl px-3 py-2 text-xs"
                      type="button"
                      onClick={() => elegirLote(l)}
                    >
                      <span className="min-w-0">
                        <span className="block truncate font-bold text-black dark:text-white">
                          Lote {l.numero}
                          {l.nombre ? ` · ${l.nombre}` : ''}
                        </span>
                        <span className="text-body-color dark:text-body-color-dark">
                          {l.n_franjas} franjas × {l.n_columnas} columnas = {l.parcelas_total} parcelas
                        </span>
                      </span>
                      <span className="flex shrink-0 gap-1">
                        {l.fases.map((f) => (
                          <span
                            key={f.id}
                            className="h-2.5 w-2.5 rounded-full"
                            title={f.nombre}
                            style={{ background: USO[f.uso].color }}
                          />
                        ))}
                      </span>
                    </BotonTarjeta>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-xs text-body-color dark:text-body-color-dark">
                {center.imagen_url
                  ? 'Aún no hay lotes. Usa "Nuevo lote" y traza su contorno sobre la imagen.'
                  : 'Primero sube la imagen del center.'}
              </p>
            )}
          </section>
        ) : (
          <section className="tarjeta space-y-3 p-5">
            <div className="flex items-center justify-between">
              <h3 className="font-titulo text-sm font-bold text-black dark:text-white">
                {borrador.id ? `Lote ${borrador.numero}` : 'Nuevo lote'}
              </h3>
              <BotonLink
                tono="neutro"
                tamano="xs"
                type="button"
                onClick={() => {
                  cancelar();
                  setBorrador(null);
                }}
              >
                Cerrar
              </BotonLink>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Etiqueta texto="Número">
                <input
                  type="number"
                  min={1}
                  className="campo"
                  value={borrador.numero}
                  onChange={(e) => set('numero', Number(e.target.value))}
                />
              </Etiqueta>
              <Etiqueta texto="Nombre (opcional)">
                <input
                  className="campo"
                  maxLength={100}
                  value={borrador.nombre}
                  onChange={(e) => set('nombre', e.target.value)}
                />
              </Etiqueta>
              <Etiqueta texto="Franjas">
                <input
                  type="number"
                  min={1}
                  max={500}
                  className="campo"
                  value={borrador.n_franjas}
                  onChange={(e) => set('n_franjas', Number(e.target.value))}
                />
              </Etiqueta>
              <Etiqueta texto="Columnas">
                <input
                  type="number"
                  min={1}
                  max={26}
                  className="campo"
                  value={borrador.n_columnas}
                  onChange={(e) => set('n_columnas', Number(e.target.value))}
                />
              </Etiqueta>
              <Etiqueta texto="Las franjas van de">
                <select
                  className="campo"
                  value={borrador.eje}
                  onChange={(e) => set('eje', e.target.value as 'X' | 'Y')}
                >
                  <option value="X">Izquierda → derecha</option>
                  <option value="Y">Arriba → abajo</option>
                </select>
              </Etiqueta>
              <Etiqueta texto="Superficie (ha)">
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  className="campo"
                  value={borrador.superficie}
                  onChange={(e) => set('superficie', e.target.value)}
                />
              </Etiqueta>
            </div>
            <p className="rounded-xl bg-primary/10 px-3 py-2 text-xs font-bold text-primary dark:bg-white/10 dark:text-white">
              {borrador.n_franjas || 0} × {borrador.n_columnas || 0} ={' '}
              {(borrador.n_franjas || 0) * (borrador.n_columnas || 0)} parcelas · código L{borrador.numero}F1CA …
            </p>
            {borrador.id && (
              <Etiqueta texto="Estado">
                <select
                  className="campo"
                  value={borrador.estado}
                  onChange={(e) => set('estado', e.target.value as 'ACTIVO' | 'INACTIVO')}
                >
                  <option value="ACTIVO">Activo</option>
                  <option value="INACTIVO">Inactivo</option>
                </select>
              </Etiqueta>
            )}
            <div className="flex flex-wrap gap-2">
              <Boton type="button" variante="secondary" onClick={redibujar} disabled={!!dibujo}>
                <VscEdit /> {borrador.contorno.length >= 3 ? 'Volver a trazar' : 'Trazar contorno'}
              </Boton>
              <Boton type="button" cargando={guardando} disabled={!puedeGuardar} onClick={guardar}>
                <VscCheck /> {guardando ? 'Guardando…' : 'Guardar lote'}
              </Boton>
              {borrador.id && (
                <Boton type="button" variante="danger" onClick={eliminar}>
                  <VscTrash /> Eliminar
                </Boton>
              )}
            </div>
            {borrador.contorno.length >= 3 && !dibujo && (
              <p className="text-[11px] font-semibold text-gray-500 dark:text-gray-400">
                Arrastra los puntos para ajustar la forma · toca un punto medio para agregar un vértice · doble toque en
                un punto para quitarlo.
              </p>
            )}
            {borrador.contorno.length < 3 && !dibujo && (
              <p className="text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                Falta el contorno: tócalo sobre la imagen.
              </p>
            )}
          </section>
        )}

        {borrador?.id && campaniaId && loteActual && (
          <PanelFases
            lote={loteActual}
            campaniaId={campaniaId}
            campanias={campanias}
            lotes={mapa?.lotes ?? []}
            onCambio={() => recargar()}
          />
        )}
      </aside>
    </div>
  );
};

const Manijas: React.FC<{
  v: { tx: number; ty: number; bw: number; bh: number; k: number };
  contorno: number[][];
  onMover: (i: number, p: Punto) => void;
  onInsertar: (i: number) => void;
  onQuitar: (i: number) => void;
}> = ({ v, contorno, onMover, onInsertar, onQuitar }) => {
  const arrastrar = (e: React.PointerEvent, i: number) => {
    e.stopPropagation();
    e.preventDefault();
    const ini = { x: e.clientX, y: e.clientY };
    const p0 = contorno[i];
    const mover = (ev: PointerEvent) =>
      onMover(i, [p0[0] + (ev.clientX - ini.x) / (v.bw * v.k), p0[1] + (ev.clientY - ini.y) / (v.bh * v.k)]);
    const soltar = () => {
      window.removeEventListener('pointermove', mover);
      window.removeEventListener('pointerup', soltar);
    };
    window.addEventListener('pointermove', mover);
    window.addEventListener('pointerup', soltar);
  };
  const aPx = (p: number[]) => ({ left: v.tx + p[0] * v.bw * v.k, top: v.ty + p[1] * v.bh * v.k });
  return (
    <>
      {contorno.map((p, i) => {
        const q = contorno[(i + 1) % contorno.length];
        return (
          <BotonLibre
            key={`m${i}`}
            type="button"
            title="Agregar un vértice aquí"
            className="pointer-events-auto absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white bg-white/50 opacity-70 hover:scale-125 hover:opacity-100"
            style={aPx([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2])}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              onInsertar(i);
            }}
          />
        );
      })}
      {contorno.map((p, i) => (
        <span
          key={`v${i}`}
          title="Arrástralo para ajustar · doble toque para quitarlo"
          className="pointer-events-auto absolute h-4 w-4 -translate-x-1/2 -translate-y-1/2 cursor-grab touch-none rounded-full border-2 border-white bg-primary shadow-lg active:cursor-grabbing"
          style={aPx(p)}
          onPointerDown={(e) => arrastrar(e, i)}
          onDoubleClick={(e) => {
            e.stopPropagation();
            onQuitar(i);
          }}
        />
      ))}
    </>
  );
};

const Trazo: React.FC<{ dibujo: { tipo: 'rect' | 'poli'; puntos: Punto[] }; cursor: Punto | null }> = ({
  dibujo,
  cursor,
}) => {
  const ln = { vectorEffect: 'non-scaling-stroke' } as React.CSSProperties;
  if (dibujo.tipo === 'rect') {
    const a = dibujo.puntos[0];
    const b = cursor ?? a;
    return (
      <rect
        x={Math.min(a[0], b[0])}
        y={Math.min(a[1], b[1])}
        width={Math.abs(a[0] - b[0])}
        height={Math.abs(a[1] - b[1])}
        fill="#34d399"
        fillOpacity={0.25}
        stroke="#ffffff"
        strokeWidth={2}
        strokeDasharray="6 4"
        style={ln}
        pointerEvents="none"
      />
    );
  }
  const pts = cursor ? [...dibujo.puntos, cursor] : dibujo.puntos;
  return (
    <polyline
      points={pts.map((p) => p.join(',')).join(' ')}
      fill="#34d399"
      fillOpacity={0.2}
      stroke="#ffffff"
      strokeWidth={2}
      strokeDasharray="6 4"
      style={ln}
      pointerEvents="none"
    />
  );
};

const FASE_VACIA = { nombre: '', franja_desde: 1, franja_hasta: 1, uso: 'ENSAYO' as UsoFase, nota: '' };

const PanelFases: React.FC<{
  lote: Lote;
  campaniaId: number;
  campanias: Campania[];
  lotes: Lote[];
  onCambio: () => void;
}> = ({ lote, campaniaId, campanias, lotes, onCambio }) => {
  const toast = useToast();
  const [form, setForm] = useState<{
    id: number | null;
    nombre: string;
    franja_desde: number;
    franja_hasta: number;
    uso: UsoFase;
    nota: string;
  }>({ id: null, ...FASE_VACIA });
  const [desde, setDesde] = useState<number | ''>('');
  const [ocupado, setOcupado] = useState(false);
  const otras = campanias.filter((c) => c.id !== campaniaId);
  const campania = campanias.find((c) => c.id === campaniaId);

  useEffect(() => {
    const ultima = Math.max(0, ...lote.fases.map((f) => f.franja_hasta));
    setForm({
      id: null,
      ...FASE_VACIA,
      franja_desde: Math.min(lote.n_franjas, ultima + 1),
      franja_hasta: lote.n_franjas,
    });
  }, [lote.id, campaniaId]);

  const guardar = async () => {
    const f: FaseForm = {
      campania_id: campaniaId,
      nombre: form.nombre.trim(),
      franja_desde: Number(form.franja_desde),
      franja_hasta: Number(form.franja_hasta),
      uso: form.uso,
      nota: form.nota.trim() || null,
    };
    if (!f.nombre) return toast.error('Falta el nombre de la fase', 'Por ejemplo: Soya, Avena negra, Pasto');
    setOcupado(true);
    try {
      if (form.id) await trialsService.actualizarFase(form.id, f);
      else await trialsService.crearFase(lote.id, f);
      toast.success(form.id ? 'Fase actualizada' : 'Fase creada');
      onCambio();
    } catch (e) {
      toast.error('No se pudo guardar la fase', mensajeError(e, 'Revisa las franjas'));
    } finally {
      setOcupado(false);
    }
  };

  const editar = (f: Fase) =>
    setForm({
      id: f.id,
      nombre: f.nombre,
      franja_desde: f.franja_desde,
      franja_hasta: f.franja_hasta,
      uso: f.uso,
      nota: f.nota || '',
    });

  const quitar = async (f: Fase) => {
    if (!window.confirm(`¿Quitar la fase "${f.nombre}" (franjas ${f.franja_desde}–${f.franja_hasta})?`)) return;
    try {
      await trialsService.eliminarFase(f.id);
      onCambio();
    } catch (e) {
      toast.error('No se pudo quitar la fase', mensajeError(e, 'Inténtalo de nuevo'));
    }
  };

  const copiar = async (todos: boolean) => {
    if (!desde) return;
    setOcupado(true);
    let copiadas = 0;
    let fallidos = 0;
    try {
      for (const l of todos ? lotes : [lote]) {
        try {
          const r = await trialsService.copiarFases(l.id, Number(desde), campaniaId);
          copiadas += r?.copiadas ?? 0;
        } catch {
          fallidos++;
        }
      }
      if (copiadas)
        toast.success(
          `${copiadas} fases copiadas`,
          fallidos ? `${fallidos} lote(s) no se copiaron (ya tenían fases que se cruzan)` : undefined,
        );
      else toast.error('No se copió ninguna fase', 'Ya existen fases en esas franjas o la campaña de origen no tiene');
      onCambio();
    } finally {
      setOcupado(false);
    }
  };

  return (
    <section className="tarjeta space-y-3 p-5">
      <div>
        <h3 className="font-titulo text-sm font-bold text-black dark:text-white">Fases · Lote {lote.numero}</h3>
        <p className="text-[11px] text-body-color dark:text-body-color-dark">
          Qué se hace en cada bloque de franjas durante {campania?.nombre ?? 'la campaña'}. Cambian cada campaña.
        </p>
      </div>

      {lote.fases.length === 0 ? (
        <p className="text-xs text-body-color dark:text-body-color-dark">Sin fases en esta campaña.</p>
      ) : (
        <ul className="space-y-1.5">
          {lote.fases.map((f) => (
            <li
              key={f.id}
              className="flex items-center gap-2 rounded-xl border border-stroke px-3 py-2 text-xs dark:border-stroke-dark"
            >
              <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: USO[f.uso].color }} />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-bold text-black dark:text-white">{f.nombre}</span>
                <span className="text-body-color dark:text-body-color-dark">
                  {USO[f.uso].etiqueta} · franjas {f.franja_desde}–{f.franja_hasta}
                  {f.nota ? ` · ${f.nota}` : ''}
                </span>
              </span>
              <BotonIcono type="button" etiqueta={`Editar ${f.nombre}`} tamano="sm" onClick={() => editar(f)}>
                <VscEdit />
              </BotonIcono>
              <BotonIcono type="button" etiqueta={`Quitar ${f.nombre}`} tamano="sm" onClick={() => quitar(f)}>
                <VscTrash />
              </BotonIcono>
            </li>
          ))}
        </ul>
      )}

      <div className="space-y-2 rounded-2xl bg-gray-light/60 p-3 dark:bg-white/5">
        <p className="text-[11px] font-bold uppercase tracking-wide text-black/60 dark:text-white/60">
          {form.id ? 'Editar fase' : 'Nueva fase'}
        </p>
        <div className="grid grid-cols-3 gap-2">
          <input
            aria-label="Nombre (Soya, Avena negra…)"
            className="campo col-span-3"
            placeholder="Nombre (Soya, Avena negra…)"
            maxLength={100}
            value={form.nombre}
            onChange={(e) => setForm({ ...form, nombre: e.target.value })}
          />
          <Etiqueta texto="Desde F">
            <input
              type="number"
              min={1}
              max={lote.n_franjas}
              className="campo"
              value={form.franja_desde}
              onChange={(e) => setForm({ ...form, franja_desde: Number(e.target.value) })}
            />
          </Etiqueta>
          <Etiqueta texto="Hasta F">
            <input
              type="number"
              min={1}
              max={lote.n_franjas}
              className="campo"
              value={form.franja_hasta}
              onChange={(e) => setForm({ ...form, franja_hasta: Number(e.target.value) })}
            />
          </Etiqueta>
          <Etiqueta texto="Uso">
            <select
              className="campo"
              value={form.uso}
              onChange={(e) => setForm({ ...form, uso: e.target.value as UsoFase })}
            >
              {(Object.keys(USO) as UsoFase[]).map((u) => (
                <option key={u} value={u}>
                  {USO[u].etiqueta}
                </option>
              ))}
            </select>
          </Etiqueta>
        </div>
        <p className="text-[11px] text-body-color dark:text-body-color-dark">{USO[form.uso].descripcion}.</p>
        <input
          aria-label="Nota (opcional)"
          className="campo"
          placeholder="Nota (opcional)"
          maxLength={255}
          value={form.nota}
          onChange={(e) => setForm({ ...form, nota: e.target.value })}
        />
        <div className="flex gap-2">
          <Boton type="button" tamano="sm" cargando={ocupado} onClick={guardar}>
            <VscCheck /> {form.id ? 'Guardar cambios' : 'Agregar fase'}
          </Boton>
          {form.id && (
            <Boton type="button" variante="secondary" tamano="sm" onClick={() => setForm({ id: null, ...FASE_VACIA })}>
              Cancelar
            </Boton>
          )}
        </div>
      </div>

      {otras.length > 0 && (
        <div className="space-y-2 border-t border-dashed border-stroke pt-3 dark:border-stroke-dark">
          <p className="text-[11px] font-bold uppercase tracking-wide text-black/60 dark:text-white/60">
            Copiar fases de otra campaña
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Campaña de la que se copian las fases"
              className="campo campo-sm !w-auto"
              value={desde}
              onChange={(e) => setDesde(e.target.value ? Number(e.target.value) : '')}
            >
              <option value="">Elegir campaña…</option>
              {otras.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nombre}
                </option>
              ))}
            </select>
            <Boton
              type="button"
              variante="secondary"
              tamano="sm"
              cargando={ocupado}
              disabled={!desde}
              onClick={() => copiar(false)}
            >
              Este lote
            </Boton>
            <Boton
              type="button"
              variante="secondary"
              tamano="sm"
              cargando={ocupado}
              disabled={!desde}
              onClick={() => copiar(true)}
            >
              Todos los lotes
            </Boton>
          </div>
        </div>
      )}
    </section>
  );
};

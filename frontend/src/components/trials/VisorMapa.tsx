import React, { forwardRef, ReactNode, useCallback, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from 'react';
import { VscAdd, VscRemove, VscScreenFull, VscScreenNormal, VscTarget } from 'react-icons/vsc';
import type { Caja, Punto } from './geometria';
import { BotonLibre } from '../ui/Controles';

export interface VistaMapa {
  k: number;
  tx: number;
  ty: number;
  /** tamaño de la imagen a zoom 1 (px) */
  bw: number;
  bh: number;
  /** tamaño del visor (px) */
  cw: number;
  ch: number;
}

export interface Margen {
  l: number;
  r: number;
  t: number;
  b: number;
}

export interface VisorMapaRef {
  /** Encuadra una caja (proporción de la imagen) dejando margen libre para las tarjetas flotantes */
  ajustar: (caja: Caja | null, margen?: Partial<Margen>, kMax?: number) => void;
  acercar: (factor: number) => void;
  /** Pantalla (px del visor) de un punto de la imagen */
  aPantalla: (p: Punto) => Punto;
}

interface Props {
  src: string;
  ancho: number;
  alto: number;
  className?: string;
  /** Capa dentro de la imagen (SVG en proporción 0..1); se acerca y se mueve con ella */
  mundo?: ReactNode;
  /** Capa en pantalla (etiquetas HTML de tamaño fijo) */
  pantalla?: (v: VistaMapa) => ReactNode;
  /** Clic sin arrastre sobre el fondo; recibe el punto en proporción de la imagen */
  onClickFondo?: (p: Punto, e: React.MouseEvent) => void;
  onMover?: (p: Punto | null) => void;
  cursor?: string;
  kMax?: number;
  /** Velo sobre la imagen para dar contraste a las tarjetas de vidrio */
  velo?: boolean;
  /** Margen libre (tarjetas flotantes) con el que se encuadra la vista general del center */
  margenBase?: Partial<Margen>;
  /** 'cubrir': la imagen siempre llena el visor y no se puede arrastrar más allá de sus bordes. 'contener': se ve entera (con holgura). */
  ajuste?: 'cubrir' | 'contener';
  /** Solo en 'cubrir': cuánto puede retirarse la imagen de cada borde (px), p. ej. lo que tapa el menú flotante */
  holgura?: Partial<Margen>;
}


/** Visor de la imagen del center: arrastrar para mover, rueda o pellizco para acercar. Una sola imagen, sin servicios externos. */
export const VisorMapa = forwardRef<VisorMapaRef, Props>(function VisorMapa(
  { src, ancho, alto, className = '', mundo, pantalla, onClickFondo, onMover, cursor, kMax = 40, velo = true, margenBase, ajuste = 'contener', holgura },
  ref,
) {
  const contRef = useRef<HTMLDivElement>(null);
  const [tam, setTam] = useState({ cw: 0, ch: 0 });
  const [vista, setVista] = useState({ k: 1, tx: 0, ty: 0 });
  const [arrastrando, setArrastrando] = useState(false);
  // La vista "viva" está en vistaRef; React solo la pinta una vez por cuadro (rAF), por muchos eventos de rueda o puntero que lleguen.
  const vistaRef = useRef(vista);
  const rafPintar = useRef(0);
  const rafAnim = useRef(0);
  const timerMov = useRef(0);
  const movido = useRef(false);
  const centrado = useRef(true);

  const cubrir = ajuste === 'cubrir';
  const K_MIN = cubrir ? 1 : 0.4;
  const asp = ancho / alto || 1;
  const bw = tam.cw && tam.ch ? (cubrir ? Math.max(tam.cw, tam.ch * asp) : Math.min(tam.cw, tam.ch * asp)) : 0;
  const bh = bw / asp;
  const kTope = kMax; // sin tope por resolución: se puede acercar todo lo que se quiera
  const geo = useRef({ bw, bh, cw: tam.cw, ch: tam.ch, kTope: kMax });
  geo.current = { bw, bh, cw: tam.cw, ch: tam.ch, kTope };

  // Tamaño del visor
  useLayoutEffect(() => {
    const el = contRef.current;
    if (!el) return;
    const medir = () => setTam({ cw: el.clientWidth, ch: el.clientHeight });
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  /** Publica una vista nueva: se pinta como máximo una vez por cuadro */
  const empujar = useCallback((v: { k: number; tx: number; ty: number }) => {
    vistaRef.current = v;
    if (!rafPintar.current) {
      rafPintar.current = requestAnimationFrame(() => {
        rafPintar.current = 0;
        setVista(vistaRef.current);
      });
    }
  }, []);

  /** Mientras el mapa se mueve se apaga el desenfoque del vidrio y el resaltado por cursor (lo más caro de pintar) */
  const marcarMovimiento = useCallback(() => {
    document.body.classList.add('mapa-moviendo');
    window.clearTimeout(timerMov.current);
    timerMov.current = window.setTimeout(() => document.body.classList.remove('mapa-moviendo'), 180);
  }, []);

  /** Movimiento directo (arrastre, rueda, pellizco) */
  const fijar = useCallback(
    (v: { k: number; tx: number; ty: number }) => {
      cancelAnimationFrame(rafAnim.current);
      empujar(v);
      marcarMovimiento();
    },
    [empujar, marcarMovimiento],
  );

  /** Transición suave hacia una vista (encuadres y botones de zoom) */
  const animarA = useCallback(
    (dest: { k: number; tx: number; ty: number }, ms = 520) => {
      cancelAnimationFrame(rafAnim.current);
      const ini = vistaRef.current;
      const t0 = performance.now();
      const paso = (t: number) => {
        const p = Math.min(1, (t - t0) / ms);
        const e = 1 - Math.pow(1 - p, 3);
        empujar({ k: ini.k * Math.pow(dest.k / ini.k, e), tx: ini.tx + (dest.tx - ini.tx) * e, ty: ini.ty + (dest.ty - ini.ty) * e });
        marcarMovimiento();
        if (p < 1) rafAnim.current = requestAnimationFrame(paso);
      };
      rafAnim.current = requestAnimationFrame(paso);
    },
    [empujar, marcarMovimiento],
  );

  useEffect(
    () => () => {
      cancelAnimationFrame(rafPintar.current);
      cancelAnimationFrame(rafAnim.current);
      window.clearTimeout(timerMov.current);
      document.body.classList.remove('mapa-moviendo');
    },
    [],
  );

  const holguraRef = useRef<Margen>({ l: 0, r: 0, t: 0, b: 0 });
  holguraRef.current = { l: 0, r: 0, t: 0, b: 0, ...holgura };
  const margenRef = useRef<Margen>({ l: 0, r: 0, t: 0, b: 0 });
  margenRef.current = { l: 0, r: 0, t: 0, b: 0, ...margenBase };

  const limitar = useCallback(
    (k: number, tx: number, ty: number) => {
      const { bw: w, bh: h, cw, ch } = geo.current;
      if (cubrir) {
        // la imagen nunca deja ver el fondo: sus bordes quedan pegados al visor
        const hg = holguraRef.current;
        return { k, tx: Math.min(hg.l, Math.max(cw - w * k - hg.r, tx)), ty: Math.min(hg.t, Math.max(ch - h * k - hg.b, ty)) };
      }
      // holgura para poder dejar el lote a un lado, junto a las tarjetas
      const eje = (sz: number, cs: number, t: number, sl: number) => Math.min(Math.max(cs - sz, 0) + sl, Math.max(Math.min(cs - sz, 0) - sl, t));
      return { k, tx: eje(w * k, cw, tx, cw * 0.4), ty: eje(h * k, ch, ty, ch * 0.4) };
    },
    [cubrir],
  );

  /** Vista general: toda la imagen dentro del espacio libre */
  const centrar = useCallback(() => {
    const { bw: w, bh: h, cw, ch } = geo.current;
    if (cubrir) return { k: 1, tx: (cw - w) / 2, ty: (ch - h) / 2 };
    const m = margenRef.current;
    const libreW = Math.max(120, cw - m.l - m.r);
    const libreH = Math.max(120, ch - m.t - m.b);
    const k = Math.min(1, libreW / w, libreH / h);
    return { k, tx: m.l + (libreW - w * k) / 2, ty: m.t + (libreH - h * k) / 2 };
  }, [cubrir]);

  // Al cambiar el tamaño, si estaba en la vista general, se vuelve a centrar
  useEffect(() => {
    if (bw && centrado.current) empujar(centrar());
    else if (bw) empujar(limitar(vistaRef.current.k, vistaRef.current.tx, vistaRef.current.ty));
  }, [bw, bh, tam.cw, tam.ch, centrar, limitar, empujar, margenBase?.l, margenBase?.r, margenBase?.t, margenBase?.b]);

  const ajustar = useCallback(
    (caja: Caja | null, margen?: Partial<Margen>, kTopeCaja = kMax) => {
      if (!caja) {
        centrado.current = true;
        animarA(centrar());
        return;
      }
      const m = { l: 40, r: 40, t: 70, b: 40, ...margen };
      const { bw: w, bh: h, cw, ch } = geo.current;
      const libreW = Math.max(120, cw - m.l - m.r);
      const libreH = Math.max(120, ch - m.t - m.b);
      const cajaW = Math.max(0.0005, caja.x1 - caja.x0);
      const cajaH = Math.max(0.0005, caja.y1 - caja.y0);
      const k = Math.min(kTopeCaja, Math.max(K_MIN, Math.min(libreW / (w * cajaW), libreH / (h * cajaH))));
      const cx = (caja.x0 + caja.x1) / 2;
      const cy = (caja.y0 + caja.y1) / 2;
      centrado.current = false;
      animarA(limitar(k, m.l + libreW / 2 - cx * w * k, m.t + libreH / 2 - cy * h * k));
    },
    [centrar, kMax, limitar, K_MIN, animarA],
  );

  const zoomEn = useCallback(
    (px: number, py: number, factor: number, suave = false) => {
      const v = vistaRef.current;
      const { bw: w, bh: h } = geo.current;
      if (!w) return;
      const k = Math.min(geo.current.kTope, Math.max(K_MIN, v.k * factor));
      const u = (px - v.tx) / (w * v.k);
      const t = (py - v.ty) / (h * v.k);
      centrado.current = false;
      const dest = limitar(k, px - u * w * k, py - t * h * k);
      if (suave) animarA(dest, 320);
      else fijar(dest);
    },
    [limitar, K_MIN, animarA, fijar],
  );

  useImperativeHandle(
    ref,
    () => ({
      ajustar,
      acercar: (f) => zoomEn(geo.current.cw / 2, geo.current.ch / 2, f, true),
      aPantalla: (p) => {
        const v = vistaRef.current;
        return [v.tx + p[0] * geo.current.bw * v.k, v.ty + p[1] * geo.current.bh * v.k];
      },
    }),
    [ajustar, zoomEn],
  );

  // Rueda del ratón (listener no pasivo para poder impedir el scroll de la página)
  useEffect(() => {
    const el = contRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const r = el.getBoundingClientRect();
      zoomEn(e.clientX - r.left, e.clientY - r.top, Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0018)));
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [zoomEn]);

  // Arrastre y pellizco (con listeners en window para no robarle el clic a las formas)
  const punteros = useRef(new Map<number, { x: number; y: number }>());
  const gesto = useRef<{ dist: number } | null>(null);

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    movido.current = false;
    const el = contRef.current!;
    const r = el.getBoundingClientRect();
    punteros.current.set(e.pointerId, { x: e.clientX - r.left, y: e.clientY - r.top });
    const inicio = { x: e.clientX, y: e.clientY };
    let ultimo = { x: e.clientX, y: e.clientY };
    if (punteros.current.size === 2) {
      const [a, b] = [...punteros.current.values()];
      gesto.current = { dist: Math.hypot(a.x - b.x, a.y - b.y) };
    }

    const mover = (ev: PointerEvent) => {
      const rr = el.getBoundingClientRect();
      if (punteros.current.has(ev.pointerId)) punteros.current.set(ev.pointerId, { x: ev.clientX - rr.left, y: ev.clientY - rr.top });
      if (punteros.current.size >= 2 && gesto.current) {
        const [a, b] = [...punteros.current.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (gesto.current.dist > 0) zoomEn((a.x + b.x) / 2, (a.y + b.y) / 2, d / gesto.current.dist);
        gesto.current.dist = d;
        movido.current = true;
        return;
      }
      if (!movido.current && Math.hypot(ev.clientX - inicio.x, ev.clientY - inicio.y) < 4) return;
      if (!movido.current) {
        movido.current = true;
        setArrastrando(true);
      }
      const dx = ev.clientX - ultimo.x;
      const dy = ev.clientY - ultimo.y;
      ultimo = { x: ev.clientX, y: ev.clientY };
      centrado.current = false;
      const v = vistaRef.current;
      fijar(limitar(v.k, v.tx + dx, v.ty + dy));
    };
    const soltar = (ev: PointerEvent) => {
      punteros.current.delete(ev.pointerId);
      if (punteros.current.size < 2) gesto.current = null;
      if (punteros.current.size === 0) {
        setArrastrando(false);
        window.removeEventListener('pointermove', mover);
        window.removeEventListener('pointerup', soltar);
        window.removeEventListener('pointercancel', soltar);
      }
    };
    window.addEventListener('pointermove', mover);
    window.addEventListener('pointerup', soltar);
    window.addEventListener('pointercancel', soltar);
  };

  const aProporcion = (e: { clientX: number; clientY: number }): Punto => {
    const r = contRef.current!.getBoundingClientRect();
    const v = vistaRef.current;
    const { bw: w, bh: h } = geo.current;
    return [(e.clientX - r.left - v.tx) / (w * v.k), (e.clientY - r.top - v.ty) / (h * v.k)];
  };

  const onClick = (e: React.MouseEvent) => {
    if (movido.current) {
      movido.current = false;
      return;
    }
    onClickFondo?.(aProporcion(e), e);
  };

  const v: VistaMapa = { ...vista, bw, bh, cw: tam.cw, ch: tam.ch };

  return (
    <div
      ref={contRef}
      onPointerDown={onPointerDown}
      onClick={onClick}
      onPointerMove={onMover ? (e) => onMover(aProporcion(e)) : undefined}
      onPointerLeave={onMover ? () => onMover(null) : undefined}
      className={`relative select-none overflow-hidden bg-black/10 [touch-action:none] dark:bg-black/40 ${className}`}
      style={{ cursor: cursor ?? (arrastrando ? 'grabbing' : 'grab') }}
    >
      {/* Misma imagen difuminada de fondo: así no se ven franjas vacías a los lados */}
      {!cubrir && <div aria-hidden className="absolute inset-0 scale-110 bg-cover bg-center opacity-80 blur-2xl" style={{ backgroundImage: `url(${src})` }} />}
      {bw > 0 && (
        <>
          {/* La foto se mueve y se agranda con la tarjeta gráfica (transform) */}
          <div className="absolute left-0 top-0 origin-top-left" style={{ width: bw, height: bh, transform: `translate3d(${vista.tx}px, ${vista.ty}px, 0) scale(${vista.k})` }}>
            <img src={src} alt="Imagen del center" draggable={false} decoding="async" className="absolute inset-0 h-full w-full object-fill" />
          </div>
          {/* Los lotes se dibujan como vectores a su tamaño real en cada cuadro: siempre nítidos, sin reescalar una capa gigante */}
          {mundo && (
            <svg className="absolute inset-0 h-full w-full" width={tam.cw} height={tam.ch}>
              <g transform={`matrix(${bw * vista.k} 0 0 ${bh * vista.k} ${vista.tx} ${vista.ty})`}>{mundo}</g>
            </svg>
          )}
        </>
      )}
      {/* Velo: aclara en modo claro y oscurece en modo oscuro para que el vidrio se lea */}
      {velo && (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/35 via-white/5 to-white/40 dark:from-black/55 dark:via-black/10 dark:to-black/65"
        />
      )}
      {pantalla && bw > 0 && <div className="pointer-events-none absolute inset-0 overflow-hidden">{pantalla(v)}</div>}
    </div>
  );
});

/** Botones de acercar / alejar / vista general (vidrio) y, si se pide, pantalla completa del navegador */
export const ControlesZoom: React.FC<{ visor: React.RefObject<VisorMapaRef>; onReset: () => void; className?: string; pantallaCompleta?: boolean }> = ({
  visor,
  onReset,
  className = '',
  pantallaCompleta = false,
}) => {
  const [full, setFull] = useState(!!document.fullscreenElement);
  useEffect(() => {
    const f = () => setFull(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', f);
    return () => document.removeEventListener('fullscreenchange', f);
  }, []);
  const alternarPantalla = () => {
    if (document.fullscreenElement) document.exitFullscreen?.();
    else document.documentElement.requestFullscreen?.().catch(() => undefined);
  };
  const botones = [
    { icono: VscAdd, titulo: 'Acercar', fn: () => visor.current?.acercar(1.6) },
    { icono: VscRemove, titulo: 'Alejar', fn: () => visor.current?.acercar(1 / 1.6) },
    { icono: VscTarget, titulo: 'Ver todo el center', fn: onReset },
    ...(pantallaCompleta ? [{ icono: full ? VscScreenNormal : VscScreenFull, titulo: full ? 'Salir de pantalla completa' : 'Pantalla completa', fn: alternarPantalla }] : []),
  ];
  return (
    <div className={`vidrio flex flex-col overflow-hidden ${className}`} onPointerDown={(e) => e.stopPropagation()} onClick={(e) => e.stopPropagation()}>
      {botones.map((b) => (
        <BotonLibre
          key={b.titulo}
          type="button"
          title={b.titulo}
          aria-label={b.titulo}
          onClick={b.fn}
          className="flex h-9 w-9 items-center justify-center text-base text-black/70 transition-colors hover:bg-white/60 hover:text-black focus:outline-none focus-visible:bg-white/60 dark:text-white/70 dark:hover:bg-white/10 dark:hover:text-white"
        >
          <b.icono />
        </BotonLibre>
      ))}
    </div>
  );
};

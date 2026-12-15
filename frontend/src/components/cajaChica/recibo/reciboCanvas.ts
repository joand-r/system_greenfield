import { montoTexto } from '../format';
import { montoEnLetras } from './numeroALetras';

/**
 * Recibo de Greenfield S.R.L. dibujado en un <canvas> con el mismo formato del talonario:
 * logo y datos de la casa matriz, RECIBO, Nº en rojo, Día/Mes/Año, Bs., "Recibimos de", "La suma de",
 * "Por concepto de", firmas "Entregue Conforme" / "Recibí Conforme" y el pie "GUIADOS POR EL CONOCIMIENTO".
 * La misma función sirve para la vista previa en pantalla, la impresión y el PDF, así los tres se ven igual.
 * Hoja A5 horizontal (210 × 148 mm). Todas las medidas de abajo están en milímetros.
 */

export const RECIBO_ANCHO_MM = 210;
export const RECIBO_ALTO_MM = 148;
export const RECIBO_EMPRESA = 'GREENFIELD S.R.L.';
/** Cuántos caracteres caben en "Por concepto de" (dos renglones) */
export const RECIBO_CONCEPTO_MAX = 150;

export interface DatosRecibo {
  /** Número de la serie (000123). null = todavía no se asignó (vista previa antes de guardar) */
  numero: string | null;
  /** AAAA-MM-DD */
  fecha: string;
  monto: number;
  concepto: string;
  /** Forma de pago: puede mezclarse (un monto en efectivo, otro con cheque, otro por banco) */
  pago?: PagoRecibo;
}

export interface PagoRecibo {
  efectivo: number;
  cheque: number;
  cheque_nro: string;
  banco: number;
  banco_nombre: string;
}

export const PAGO_VACIO: PagoRecibo = { efectivo: 0, cheque: 0, cheque_nro: '', banco: 0, banco_nombre: '' };

// Futura, la letra del talonario: Light (300) para los rótulos y DemiBold (600) para títulos y datos.
// Los archivos están en public/fonts y se registran en styles/index.css.
const FUENTE = "'Futura TS', 'Twentieth Century Pro', 'Fruitela', 'Quicksand', sans-serif";
const TEXTO = '#3b3b3b';
const VALOR = '#141414';
const CAMPO = '#e3e3e3';
const ROJO = '#d6191f';
const VERDE_GRIS = '#6b7d69';
const LINEA_PIE = '#a94a40';

export const LOGO_RECIBO_URL = '/images/logo/greenfield-recibo.png';

let logoCache: Promise<HTMLImageElement | null> | null = null;
/** Carga el logo una sola vez; si falla, el recibo se dibuja igual sin él */
export const cargarLogoRecibo = (): Promise<HTMLImageElement | null> => {
  if (!logoCache) {
    logoCache = new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = LOGO_RECIBO_URL;
    });
  }
  return logoCache;
};

/** Espera a que las fuentes de la marca estén listas antes de dibujar */
export const cargarFuentesRecibo = async (): Promise<void> => {
  try {
    await Promise.all([
      document.fonts.load("300 20px 'Futura TS'"),
      document.fonts.load("600 20px 'Futura TS'"),
    ]);
  } catch {
    /* sin fuentes: se usa la de respaldo */
  }
};

const partesFecha = (iso: string) => {
  const [y = '', m = '', d = ''] = (iso || '').slice(0, 10).split('-');
  return { dia: d, mes: m, anio: y };
};

/** Reparte el texto en renglones de distinto ancho; si no entra, el último termina con "…" */
const repartir = (ctx: CanvasRenderingContext2D, texto: string, anchos: number[]): string[] => {
  const palabras = texto.replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
  const lineas: string[] = [];
  let i = 0;
  for (let l = 0; l < anchos.length && i < palabras.length; l++) {
    let linea = '';
    while (i < palabras.length) {
      const prueba = linea ? `${linea} ${palabras[i]}` : palabras[i];
      if (ctx.measureText(prueba).width <= anchos[l]) {
        linea = prueba;
        i++;
      } else break;
    }
    // Palabra más ancha que el renglón: se corta
    if (!linea && i < palabras.length) {
      let corte = palabras[i];
      while (corte.length > 1 && ctx.measureText(corte).width > anchos[l]) corte = corte.slice(0, -1);
      linea = corte;
      palabras[i] = palabras[i].slice(corte.length);
      if (!palabras[i]) i++;
    }
    lineas.push(linea);
  }
  if (i < palabras.length && lineas.length) {
    let ultima = `${lineas[lineas.length - 1]}…`;
    while (ultima.length > 1 && ctx.measureText(ultima).width > anchos[lineas.length - 1]) ultima = `${ultima.slice(0, -2)}…`;
    lineas[lineas.length - 1] = ultima;
  }
  return lineas;
};

/**
 * Dibuja el recibo completo en `ctx`. `s` = píxeles por milímetro (el lienzo mide 210·s × 148·s).
 */
export const dibujarRecibo = (ctx: CanvasRenderingContext2D, s: number, datos: DatosRecibo, logo: HTMLImageElement | null): void => {
  const W = RECIBO_ANCHO_MM * s;
  const H = RECIBO_ALTO_MM * s;
  const f = (mm: number, peso: 500 | 700 = 500) => `${peso === 700 ? 600 : 300} ${mm * s}px ${FUENTE}`;
  const texto = (t: string, x: number, y: number, o: { size: number; peso?: 500 | 700; color?: string; align?: CanvasTextAlign }) => {
    ctx.font = f(o.size, o.peso ?? 500);
    ctx.fillStyle = o.color ?? TEXTO;
    ctx.textAlign = o.align ?? 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(t, x * s, y * s);
  };
  const campo = (x: number, y: number, w: number, h: number) => {
    ctx.fillStyle = CAMPO;
    ctx.fillRect(x * s, y * s, w * s, h * s);
  };

  // ── Hoja blanca
  ctx.save();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, H);

  // ── Ondas de fondo (marca de agua del talonario): 5 bandas paralelas. Salen del borde inferior (por detrás del pie y de
  //    "Entregue Conforme"), se hunden hasta rozar la línea del pie hacia el centro y suben hacia la derecha, por encima de
  //    "Bolivianos/Dólares Americanos", hasta chocar con el borde de la hoja. Los campos grises quedan encima.
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, W, H);
  ctx.clip();
  ctx.lineCap = 'butt';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#ececec';
  ctx.lineWidth = 4.6 * s;
  // Eje de la banda más baja (puntos x, y en mm); las otras cuatro van por encima, a 6,9 mm una de otra
  const eje: Array<[number, number]> = [[46, 160.1], [50.8, 149.1], [53.7, 140.5], [57.3, 134.2], [62.6, 128.5], [69.1, 124.1], [75, 121.6], [82.1, 120.1], [89.2, 120.8], [96.3, 123.1], [103.4, 125.2], [110.5, 126.2], [117.6, 125.5], [124.7, 123.4], [131.8, 120.2], [138.9, 115.9], [146, 110], [153.1, 103.3], [160.2, 96.9], [167.6, 90.6], [176.2, 84.7], [185.7, 79.6], [195.1, 76.2], [204.6, 74.1], [214.1, 72.7]];
  const curva: Array<[number, number]> = [];
  const pts = [eje[0], ...eje, eje[eje.length - 1]];
  for (let i = 1; i < pts.length - 2; i++) {
    const [p0, p1, p2, p3] = [pts[i - 1], pts[i], pts[i + 1], pts[i + 2]];
    for (let u = 0; u < 1; u += 0.1) {
      const c = (a: number, b: number, c2: number, d: number) =>
        0.5 * (2 * b + (-a + c2) * u + (2 * a - 5 * b + 4 * c2 - d) * u * u + (-a + 3 * b - 3 * c2 + d) * u * u * u);
      curva.push([c(p0[0], p1[0], p2[0], p3[0]), c(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  curva.push(eje[eje.length - 1]);
  for (let k = 0; k < 5; k++) {
    ctx.beginPath();
    curva.forEach(([x, y], i) => {
      const a = curva[Math.max(i - 1, 0)], b = curva[Math.min(i + 1, curva.length - 1)];
      const dx = b[0] - a[0], dy = b[1] - a[1];
      const n = Math.hypot(dx, dy) || 1;
      // normal hacia arriba de la curva
      const nx = dy / n, ny = -dx / n;
      const px = x + nx * k * 6.9, py = y + ny * k * 6.9;
      if (i === 0) ctx.moveTo(px * s, py * s);
      else ctx.lineTo(px * s, py * s);
    });
    ctx.stroke();
  }
  ctx.restore();

  // ── Encabezado: logo con los datos de la casa matriz
  if (logo) {
    const lw = 66;
    ctx.drawImage(logo, 10 * s, 8 * s, lw * s, (lw * logo.naturalHeight / logo.naturalWidth) * s);
  } else {
    texto(RECIBO_EMPRESA, 10, 20, { size: 6, peso: 700, color: VALOR });
  }
  texto('RECIBO', 105, 24.5, { size: 9.5, peso: 700, color: VALOR, align: 'center' });

  // ── Nº en rojo (a la derecha)
  const numero = datos.numero ? datos.numero : null;
  ctx.font = f(7.2, 700);
  const digitos = (numero ?? '------').split('');
  const paso = 4.3; // separación entre dígitos, como el sello numerador del talonario
  const xFin = 200;
  const xIni = xFin - digitos.length * paso;
  digitos.forEach((d, i) => texto(d, xIni + i * paso + paso / 2, 17.5, { size: 7.2, peso: 700, color: numero ? ROJO : '#e9a9ab', align: 'center' }));
  texto('N', xIni - 9.4, 17.5, { size: 6.8, peso: 700, color: ROJO, align: 'left' });
  texto('o', xIni - 4.2, 15.1, { size: 4, peso: 700, color: ROJO, align: 'left' });
  ctx.fillStyle = ROJO;
  ctx.fillRect((xIni - 4.1) * s, 15.8 * s, 2.2 * s, 0.4 * s);

  // ── Día / Mes / Año
  const cajas = [145, 164, 183];
  ['Día', 'Mes', 'Año'].forEach((t, i) => texto(t, cajas[i] + 8.5, 28.2, { size: 3.1, color: TEXTO, align: 'center' }));
  const fh = partesFecha(datos.fecha);
  [fh.dia, fh.mes, fh.anio].forEach((v, i) => {
    campo(cajas[i], 30, 17, 8.5);
    if (v) texto(v, cajas[i] + 8.5, 36.2, { size: 4.6, color: VALOR, align: 'center' });
  });

  // ── Bs. y $us
  const H_CAMPO = 6.8;
  texto('Bs.', 75, 45.6, { size: 4.2, align: 'right' });
  campo(76.6, 40.6, 7, H_CAMPO);
  campo(84, 40.6, 51, H_CAMPO);
  texto(montoTexto(datos.monto), 86, 45.8, { size: 4.8, peso: 700, color: VALOR });
  texto('$us', 146, 45.6, { size: 4.2, align: 'right' });
  campo(147.6, 40.6, 6.2, H_CAMPO);
  campo(154.2, 40.6, 43, H_CAMPO);

  // ── Recibimos de
  texto('Recibimos de:', 10, 53.9, { size: 4.2 });
  campo(36, 48.9, 161, H_CAMPO);
  texto(RECIBO_EMPRESA, 38, 53.7, { size: 4.6, peso: 700, color: VALOR });

  // ── La suma de (en letras)
  texto('La suma de:', 10, 62.8, { size: 4.2 });
  campo(32, 57.8, 165.4, H_CAMPO);
  campo(10, 66.5, 131.6, H_CAMPO);
  ctx.font = f(4.4, 500);
  const lineasLetras = repartir(ctx, montoEnLetras(datos.monto), [161 * s, 127 * s]);
  if (lineasLetras[0]) texto(lineasLetras[0], 34, 62.7, { size: 4.4, color: VALOR });
  if (lineasLetras[1]) texto(lineasLetras[1], 12, 71.4, { size: 4.4, color: VALOR });
  texto('Bolivianos/Dólares Americanos', 198.5, 71.5, { size: 4.2, align: 'right' });

  // ── Forma de pago: Efectivo · Cheque Nº · Banco, una casilla de monto cada una (se pueden combinar)
  const pago = datos.pago ?? PAGO_VACIO;
  const yP = 76.3;
  const baseP = yP + 5.0;
  const casilla = (x: number, wChica: number, xGrande: number, wGrande: number, v: number) => {
    campo(x, yP, wChica, H_CAMPO);
    campo(xGrande, yP, wGrande, H_CAMPO);
    if (v > 0) texto(montoTexto(v), xGrande + wGrande - 1.5, baseP, { size: 4.2, peso: 700, color: VALOR, align: 'right' });
  };
  texto('Efectivo', 9.5, baseP, { size: 4.2 });
  casilla(23.6, 7.1, 31, 43.4, pago.efectivo);
  texto('Cheque Nº', 76.8, baseP, { size: 4.2 });
  casilla(99.4, 6.8, 106.5, 34, pago.cheque);
  texto('Banco', 143.2, baseP, { size: 4.2 });
  casilla(156.4, 6.2, 162.9, 36, pago.banco);

  // ── Por concepto de (dos renglones)
  texto('Por concepto de:', 10, 91.1, { size: 4.2 });
  campo(42, 86.2, 157.5, H_CAMPO);
  campo(10, 96, 190, H_CAMPO);
  ctx.font = f(4.4, 500);
  const lineasConcepto = repartir(ctx, datos.concepto || '', [153 * s, 186 * s]);
  if (lineasConcepto[0]) texto(lineasConcepto[0], 44, 91, { size: 4.4, color: VALOR });
  if (lineasConcepto[1]) texto(lineasConcepto[1], 12, 100.8, { size: 4.4, color: VALOR });

  // ── Firmas
  ctx.strokeStyle = VERDE_GRIS;
  ctx.lineWidth = 0.35 * s;
  ctx.beginPath();
  ctx.moveTo(33 * s, 119.4 * s);
  ctx.lineTo(80 * s, 119.4 * s);
  ctx.moveTo(142 * s, 119.4 * s);
  ctx.lineTo(184.5 * s, 119.4 * s);
  ctx.stroke();
  texto('Entregue Conforme', 56.5, 125.8, { size: 4.2, align: 'center' });
  texto('Recibí Conforme', 163.2, 125.8, { size: 4.2, align: 'center' });

  // ── Pie
  ctx.strokeStyle = LINEA_PIE;
  ctx.lineWidth = 0.3 * s;
  ctx.beginPath();
  ctx.moveTo(8 * s, 128.3 * s);
  ctx.lineTo(202 * s, 128.3 * s);
  ctx.stroke();
  // "GUIADOS POR" normal y "EL CONOCIMIENTO" en negrilla
  ctx.font = f(3.6, 500);
  const guiados = 'GUIADOS POR ';
  texto(guiados, 10, 135.7, { size: 3.6, color: TEXTO });
  const xEl = 10 + ctx.measureText(guiados).width / s;
  texto('EL CONOCIMIENTO', xEl, 135.7, { size: 3.6, peso: 700, color: VALOR });

  // Redes sociales, al extremo derecho del pie: Facebook, WhatsApp, Instagram y YouTube
  const BLANCO = '#ffffff';
  const FONDO_ICONO = '#4f634e';
  const R = 2.9;
  const cy = 134.3;
  const xs = [182.1, 188.2, 194.2, 200.2];
  const K = 0.74; // tamaño de los círculos
  const G = 0.72; // tamaño del logo dentro del círculo
  const rr = (x: number, y: number, w: number, h: number, r: number) => {
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') ctx.roundRect(x * s, y * s, w * s, h * s, r * s);
    else ctx.rect(x * s, y * s, w * s, h * s);
  };
  xs.forEach((cx, i) => {
    // El círculo verde conserva su tamaño; solo el símbolo de adentro se reduce
    ctx.fillStyle = FONDO_ICONO;
    ctx.beginPath();
    ctx.arc(cx * s, cy * s, R * K * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.translate(cx * s, cy * s);
    ctx.scale(K * G, K * G);
    ctx.translate(-cx * s, -cy * s);
    ctx.strokeStyle = BLANCO;
    ctx.fillStyle = BLANCO;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (i === 0) {
      // Facebook: la "f" (trazo de Font Awesome, caja 320×512)
      ctx.save();
      const k = 3.9 / 512;
      ctx.translate((cx - 160 * k) * s, (cy - 256 * k) * s);
      ctx.scale(k * s, k * s);
      ctx.fill(new Path2D('M279.14 288l14.22-92.66h-88.91v-60.13c0-25.35 12.42-50.06 52.24-50.06h40.42V6.26S260.43 0 225.36 0c-73.22 0-121.08 44.38-121.08 124.72v70.62H22.89V288h81.39v224h100.17V288z'));
      ctx.restore();
    } else if (i === 1) {
      // WhatsApp: globo de diálogo con cola y el auricular dentro
      ctx.lineWidth = 0.42 * s;
      ctx.beginPath();
      ctx.moveTo((cx - 1.95) * s, (cy + 1.95) * s);
      ctx.lineTo((cx - 1.55) * s, (cy + 0.75) * s);
      ctx.arc(cx * s, (cy - 0.15) * s, 1.75 * s, Math.PI * 0.82, Math.PI * 0.82 + Math.PI * 2 - 0.0001);
      ctx.lineTo((cx - 0.8) * s, (cy + 1.5) * s);
      ctx.closePath();
      ctx.stroke();
      ctx.lineWidth = 0.62 * s;
      ctx.beginPath();
      ctx.moveTo((cx - 0.8) * s, (cy - 0.85) * s);
      ctx.quadraticCurveTo((cx - 0.7) * s, (cy + 0.55) * s, (cx + 0.75) * s, (cy + 0.75) * s);
      ctx.stroke();
    } else if (i === 2) {
      // Instagram: cuadro redondeado, lente y destello
      ctx.lineWidth = 0.4 * s;
      rr(cx - 1.6, cy - 1.6, 3.2, 3.2, 0.95);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx * s, cy * s, 0.8 * s, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc((cx + 1.08) * s, (cy - 1.08) * s, 0.2 * s, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // YouTube: pantalla redondeada con el triángulo de reproducción
      rr(cx - 1.95, cy - 1.4, 3.9, 2.8, 0.85);
      ctx.fill();
      ctx.fillStyle = FONDO_ICONO;
      ctx.beginPath();
      ctx.moveTo((cx - 0.5) * s, (cy - 0.7) * s);
      ctx.lineTo((cx + 0.85) * s, cy * s);
      ctx.lineTo((cx - 0.5) * s, (cy + 0.7) * s);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  });

  ctx.restore();
};

/** Prepara fuentes y logo, ajusta el lienzo al ancho pedido y dibuja el recibo */
export const pintarRecibo = async (canvas: HTMLCanvasElement, datos: DatosRecibo, anchoPx: number): Promise<void> => {
  const [logo] = await Promise.all([cargarLogoRecibo(), cargarFuentesRecibo()]);
  const s = anchoPx / RECIBO_ANCHO_MM;
  canvas.width = Math.round(RECIBO_ANCHO_MM * s);
  canvas.height = Math.round(RECIBO_ALTO_MM * s);
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  dibujarRecibo(ctx, s, datos, logo);
};

import { jsPDF } from 'jspdf';
import { pintarRecibo, RECIBO_ALTO_MM, RECIBO_ANCHO_MM, type DatosRecibo } from './reciboCanvas';

/** Resolución de impresión: ~300 ppp a lo ancho del recibo */
const ANCHO_IMPRESION_PX = 2480;

/**
 * Impresión fija en MEDIA CARTA: hoja carta vertical (215,9 × 279,4 mm) con el recibo en la mitad de arriba,
 * reducido para caber con un pequeño margen y centrado en esa mitad.
 */
const HOJA_MM: [number, number] = [215.9, 279.4];
const ZONA_ALTO_MM = HOJA_MM[1] / 2;
const MARGEN_MM = 5;
export const FORMATO_IMPRESION_TEXTO = 'Media carta · hoja carta, mitad de arriba';

/** Dónde queda el recibo en la hoja (mm) */
const colocacion = () => {
  const k = Math.min((HOJA_MM[0] - MARGEN_MM * 2) / RECIBO_ANCHO_MM, (ZONA_ALTO_MM - MARGEN_MM * 2) / RECIBO_ALTO_MM, 1);
  const w = RECIBO_ANCHO_MM * k;
  const h = RECIBO_ALTO_MM * k;
  return { w, h, x: (HOJA_MM[0] - w) / 2, y: (ZONA_ALTO_MM - h) / 2 };
};

const lienzoDeImpresion = async (datos: DatosRecibo): Promise<HTMLCanvasElement> => {
  const canvas = document.createElement('canvas');
  await pintarRecibo(canvas, datos, ANCHO_IMPRESION_PX);
  return canvas;
};

export const nombreArchivoRecibo = (datos: DatosRecibo): string => `Recibo Nº ${datos.numero ?? 'sin número'}.pdf`;

/** Descarga el recibo en PDF con la misma colocación que tiene al imprimirlo (media carta) */
export const descargarReciboPdf = async (datos: DatosRecibo): Promise<void> => {
  const c = colocacion();
  const canvas = await lienzoDeImpresion(datos);
  const doc = new jsPDF({ unit: 'mm', format: HOJA_MM, orientation: 'portrait' });
  doc.addImage(canvas.toDataURL('image/png'), 'PNG', c.x, c.y, c.w, c.h);
  doc.save(nombreArchivoRecibo(datos));
};

/** Abre el cuadro de impresión con el recibo en la mitad de arriba de una hoja carta */
export const imprimirRecibo = async (datos: DatosRecibo): Promise<void> => {
  const c = colocacion();
  const canvas = await lienzoDeImpresion(datos);
  const src = canvas.toDataURL('image/png');
  const iframe = document.createElement('iframe');
  iframe.setAttribute('aria-hidden', 'true');
  iframe.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;opacity:0;pointer-events:none';
  document.body.appendChild(iframe);
  const limpiar = () => window.setTimeout(() => iframe.remove(), 1500);
  const doc = iframe.contentDocument;
  const win = iframe.contentWindow;
  if (!doc || !win) {
    iframe.remove();
    throw new Error('No se pudo preparar la impresión');
  }
  const mm = (n: number) => `${n.toFixed(2)}mm`;
  doc.open();
  doc.write(
    `<!doctype html><html><head><meta charset="utf-8"><title>${nombreArchivoRecibo(datos).replace('.pdf', '')}</title>` +
      `<style>@page{size:${mm(HOJA_MM[0])} ${mm(HOJA_MM[1])};margin:0}html,body{margin:0;padding:0}` +
      `img{position:absolute;display:block;left:${mm(c.x)};top:${mm(c.y)};width:${mm(c.w)};height:${mm(c.h)}}</style>` +
      `</head><body><img id="r" src="${src}" alt="Recibo"></body></html>`,
  );
  doc.close();
  const img = doc.getElementById('r') as HTMLImageElement | null;
  const imprimir = () => {
    win.focus();
    win.print();
    limpiar();
  };
  if (img && !img.complete) img.onload = imprimir;
  else imprimir();
};

import { jsPDF } from 'jspdf';
import type { Rendicion } from './types';
import { fechaPlanilla, numCorto, periodoTexto } from './format';

/**
 * Rendición de gastos de caja chica (formulario FOR-CON-01), en PDF: hoja carta horizontal, igual a la planilla de Operaciones.
 *  · Tres firmas: Elaborado por (responsable de la caja), Revisado por y Aprobado por (siempre las mismas, vienen del servidor).
 *  · Colores: SALDO DEL MES en verde si sobra, en rojo si queda en contra; el gasto MAYOR al límite de aprobación va en rojo.
 *  · Todas las medidas salen de la planilla (1181 px de ancho) escaladas al ancho de la hoja.
 */

const M = 10; // margen (mm)
const PX = 1181; // ancho de la planilla original
type RGB = [number, number, number];
const GRIS: RGB = [217, 217, 217];
const LINEA: RGB = [150, 150, 150];
const NEGRO: RGB = [0, 0, 0];
const VERDE_FONDO: RGB = [198, 239, 206];
const VERDE_TEXTO: RGB = [0, 97, 0];
const ROJO_FONDO: RGB = [255, 199, 206];
const ROJO_TEXTO: RGB = [156, 0, 6];
const GRIS_TEXTO: RGB = [110, 110, 110];

/** Logo negro de Greenfield (public/images/logo/greenfield-negro.png), reducido para que el PDF no pese; null si no carga */
const cargarLogoNegro = (): Promise<{ data: string; ancho: number; alto: number } | null> =>
  new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const k = Math.min(1, 500 / Math.max(img.naturalWidth, img.naturalHeight));
      const ancho = Math.round(img.naturalWidth * k);
      const alto = Math.round(img.naturalHeight * k);
      const c = document.createElement('canvas');
      c.width = ancho;
      c.height = alto;
      const ctx = c.getContext('2d');
      if (!ctx) return resolve(null);
      ctx.drawImage(img, 0, 0, ancho, alto);
      resolve({ data: c.toDataURL('image/png'), ancho, alto });
    };
    img.onerror = () => resolve(null);
    img.src = '/images/logo/greenfield-negro.png';
  });

/** ¿La rendición abarca un mes completo (del 1 al último día)? Si no, es un período libre */
const esMesCompleto = (r: Rendicion): boolean => {
  const [a, m] = r.desde.split('-').map(Number);
  return r.desde.endsWith('-01') && r.hasta === `${r.desde.slice(0, 7)}-${String(new Date(a, m, 0).getDate()).padStart(2, '0')}`;
};

/** "Abril de 2026" o, si es un período libre, "10/4/2026 al 30/4/2026" */
const periodoRendicion = (r: Rendicion): string =>
  esMesCompleto(r) ? periodoTexto(r.desde.slice(0, 7)).replace(/^./, (c) => c.toUpperCase()) : `${fechaPlanilla(r.desde)} al ${fechaPlanilla(r.hasta)}`;

export const nombreArchivoRendicion = (r: Rendicion): string =>
  `Rendición caja chica - ${r.caja.nombre.replace(/[\\/:*?"<>|]/g, '-')} ${esMesCompleto(r) ? r.desde.slice(0, 7) : `${r.desde} a ${r.hasta}`}.pdf`;

export const generarRendicionPdf = async (r: Rendicion): Promise<void> => {
  const doc = new jsPDF({ unit: 'mm', format: 'letter', orientation: 'landscape' });
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const S = (W - 2 * M) / PX;
  const X = (px: number) => M + px * S;
  const Y = (px: number) => M + px * S;
  const logo = await cargarLogoNegro();

  doc.setLineWidth(0.15);
  doc.setDrawColor(...LINEA);

  const caja = (x1: number, y1: number, x2: number, y2: number, fondo?: RGB) => {
    if (fondo) {
      doc.setFillColor(...fondo);
      doc.rect(x1, y1, x2 - x1, y2 - y1, 'FD');
    } else doc.rect(x1, y1, x2 - x1, y2 - y1, 'S');
  };
  const texto = (t: string, x: number, y: number, opt: { align?: 'left' | 'center' | 'right'; color?: RGB; bold?: boolean; size?: number } = {}) => {
    doc.setFont('helvetica', opt.bold ? 'bold' : 'normal');
    doc.setFontSize(opt.size ?? 7.2);
    doc.setTextColor(...(opt.color ?? NEGRO));
    doc.text(t, x, y, { align: opt.align ?? 'left', baseline: 'middle' });
  };
  /** Casilla con texto centrado */
  const campo = (t: string, px1: number, px2: number, py: number, alto = 20, fondo?: RGB, borde = true) => {
    const x1 = X(px1), x2 = X(px2), y1 = Y(py), y2 = Y(py + alto);
    if (borde) caja(x1, y1, x2, y2, fondo);
    else if (fondo) { doc.setFillColor(...fondo); doc.rect(x1, y1, x2 - x1, y2 - y1, 'F'); }
    texto(t, (x1 + x2) / 2, (y1 + y2) / 2, { align: 'center' });
  };

  // ── Encabezado del formulario (en todas las hojas) ──
  const encabezado = (pagina: number, paginas: number) => {
    const y1 = Y(0), y2 = Y(88);
    doc.setDrawColor(...LINEA);
    caja(X(0), y1, X(PX), y2);
    doc.line(X(220), y1, X(220), y2);
    doc.line(X(955), y1, X(955), y2);
    doc.line(X(1070), Y(0), X(1070), y2);
    doc.line(X(220), Y(22), X(955), Y(22));
    [22, 44, 66].forEach((py) => doc.line(X(955), Y(py), X(PX), Y(py)));
    if (logo) {
      const alto = 72 * S;
      doc.addImage(logo.data, 'PNG', X(110) - (alto * logo.ancho) / logo.alto / 2, Y(8), (alto * logo.ancho) / logo.alto, alto);
    }
    texto('FORMULARIO', X(587), Y(11), { align: 'center' });
    texto('RENDICIÓN DE GASTOS DE CAJA CHICA', X(587), Y(55), { align: 'center', size: 7.6 });
    const filas: [string, string][] = [
      ['Código:', r.formulario.codigo],
      ['Revisión:', r.formulario.revision],
      ['Emisión:', fechaPlanilla(r.formulario.emision)],
      ['Pagina:', `${pagina}${paginas > 1 ? ` de ${paginas}` : ''}`],
    ];
    filas.forEach(([e, v], i) => {
      texto(e, X(958), Y(i * 22 + 11));
      texto(v, X(1075), Y(i * 22 + 11));
    });
  };

  // ── Datos de la caja (solo la primera hoja) ──
  const etiqueta = (t: string, pxDerecha: number, py: number) => texto(t, X(pxDerecha), Y(py + 10), { align: 'right' });
  etiqueta('Caja Chica', 97, 106);
  campo(`${r.caja.nombre}`, 100, 340, 106);
  etiqueta('Responsable', 97, 133);
  campo(r.caja.responsable, 100, 340, 133);
  etiqueta('Fecha', 97, 160);
  campo(periodoRendicion(r), 100, 340, 160);

  etiqueta('Fondo Asignado', 952, 106);
  campo(numCorto(r.fondo_asignado), 955, 1068, 106);
  doc.setFillColor(...GRIS);
  doc.rect(X(578), Y(133), X(1068) - X(578), 20 * S, 'F');
  texto('Fecha de reposición', X(634), Y(143), { align: 'center' });
  campo(r.fecha_reposicion ? fechaPlanilla(r.fecha_reposicion) : '', 693, 805, 133, 20, GRIS);
  texto('Reposición', X(952), Y(143), { align: 'right' });
  campo(numCorto(r.reposicion), 955, 1068, 133, 20, GRIS);
  etiqueta('Saldo Anterior', 952, 160);
  campo(numCorto(r.saldo_anterior), 955, 1068, 160);
  etiqueta('Total Caja Chica', 952, 188);
  campo(numCorto(r.total_caja), 955, 1068, 188);

  // ── Tabla de gastos ──
  const COL = [0, 99, 339, 580, 693, 806, 954, 1067, 1181];
  const titulos = ['Fecha', 'Ítem', 'Descripción (Para que se efectuó el gasto)', 'Documento', 'N° de documento', 'Tipo de gasto', 'Valor', 'Aprobado por'];
  const filaTitulos = (py: number) => {
    const alto = 31;
    doc.setFillColor(...GRIS);
    doc.rect(X(0), Y(py), X(PX) - X(0), alto * S, 'F');
    COL.slice(0, -1).forEach((c, i) => {
      doc.setDrawColor(...LINEA);
      doc.rect(X(c), Y(py), X(COL[i + 1]) - X(c), alto * S, 'S');
      texto(titulos[i], (X(c) + X(COL[i + 1])) / 2, Y(py + alto / 2), { align: 'center', size: i === 2 ? 6.6 : 7.2 });
    });
  };

  const LIMITE_Y = H - M - 4;
  const ALTO_FIRMAS = 30;
  const ALTO_TOTALES = 3 * 22 * S;
  let y = Y(217);
  filaTitulos(217);
  y = Y(248);
  const nuevaHoja = () => {
    doc.addPage();
    filaTitulos(108);
    y = Y(139);
  };

  doc.setFontSize(7.2);
  if (r.gastos.length === 0) {
    caja(X(0), y, X(PX), y + 8);
    texto('No hay gastos registrados en este mes', X(PX / 2), y + 4, { align: 'center', color: GRIS_TEXTO });
    y += 8;
  }
  r.gastos.forEach((g) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.2);
    const ancho = (c: number) => (X(COL[c + 1]) - X(COL[c])) - 2.4;
    const item = doc.splitTextToSize(g.item, ancho(1)) as string[];
    const desc = doc.splitTextToSize(g.descripcion, ancho(2)) as string[];
    const tipo = doc.splitTextToSize(g.tipo_gasto, ancho(5)) as string[];
    const lineas = Math.max(item.length, desc.length, tipo.length, 1);
    const alto = Math.max(26 * S, lineas * 3.1 + 2.4);
    if (y + alto > LIMITE_Y) nuevaHoja();

    const rojo = g.mayor_al_limite;
    if (rojo) {
      doc.setFillColor(255, 228, 232);
      doc.rect(X(0), y, X(PX) - X(0), alto, 'F');
    }
    COL.slice(0, -1).forEach((c, i) => {
      doc.setDrawColor(...LINEA);
      doc.rect(X(c), y, X(COL[i + 1]) - X(c), alto, 'S');
    });
    const medio = y + alto / 2;
    const centro = (c: number) => (X(COL[c]) + X(COL[c + 1])) / 2;
    const bloque = (ls: string[], c: number, alinear: 'left' | 'center') => {
      const arriba = medio - ((ls.length - 1) * 3.1) / 2;
      ls.forEach((l, k) => texto(l, alinear === 'left' ? X(COL[c]) + 1.2 : centro(c), arriba + k * 3.1, { align: alinear }));
    };
    texto(fechaPlanilla(g.fecha), centro(0), medio, { align: 'center' });
    bloque(item, 1, 'left');
    bloque(desc, 2, 'left');
    texto(g.documento, centro(3), medio, { align: 'center' });
    texto(g.nro_documento, centro(4), medio, { align: 'center' });
    bloque(tipo, 5, 'center');
    texto(numCorto(g.valor), centro(6), medio, { align: 'center', bold: rojo, color: rojo ? ROJO_TEXTO : NEGRO });
    texto(g.aprobado_por || '', centro(7), medio, { align: 'center', size: 6.6 });
    y += alto;
  });

  // ── Totales (abajo a la derecha) ──
  if (y + ALTO_TOTALES + ALTO_FIRMAS > LIMITE_Y) nuevaHoja();
  const saldoColor = r.saldo_mes < 0 ? { f: ROJO_FONDO, t: ROJO_TEXTO } : r.saldo_mes > 0 ? { f: VERDE_FONDO, t: VERDE_TEXTO } : null;
  const totales: [string, number, { f: RGB; t: RGB } | null][] = [
    ['TOTAL', r.total_gastos, null],
    ['SALDO DEL MES', r.saldo_mes, saldoColor],
    ['REPOSICIÓN', r.reposicion_de_gastos, null],
  ];
  totales.forEach(([t, v, color], i) => {
    const y1 = y + i * 22 * S;
    caja(X(806), y1, X(954), y1 + 22 * S);
    caja(X(954), y1, X(1067), y1 + 22 * S, color?.f);
    texto(t, X(809), y1 + 11 * S);
    texto(numCorto(v), X(1010.5), y1 + 11 * S, { align: 'center', bold: !!color, color: color?.t });
  });
  y += ALTO_TOTALES;

  // ── Firmas ──
  const yFirma = Math.min(Math.max(y + 22, Y(738)), H - M - 14);
  const firmas: [number, number, string, string][] = [
    [99, 339, 'Elaborado por:', r.firmas.elaborado_por],
    [520, 760, 'Revisado por:', r.firmas.revisado_por],
    [940, 1180, 'Aprobado por:', r.firmas.aprobado_por],
  ];
  doc.setDrawColor(...GRIS_TEXTO);
  firmas.forEach(([a, b, e, n]) => {
    doc.line(X(a), yFirma, X(b), yFirma);
    texto(e, X(a) + 0.5, yFirma + 3.6);
    texto(n, X(a) + 0.5, yFirma + 8);
  });

  // ── Encabezado en cada hoja y pie ──
  const total = doc.getNumberOfPages();
  for (let p = 1; p <= total; p++) {
    doc.setPage(p);
    encabezado(p, total);
    texto(
      `Generado el ${fechaPlanilla(r.generado_el)}${r.generado_por ? ` por ${r.generado_por}` : ''} · En rojo: gasto mayor a ${numCorto(r.limite)} Bs o saldo en contra · En verde: sobra saldo`,
      M, H - 6, { color: GRIS_TEXTO, size: 6 },
    );
  }

  doc.save(nombreArchivoRendicion(r));
};

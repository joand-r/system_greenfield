import { esNumerica, fechaDMA, textoCelda, type CeldaReporte, type ModeloReporte } from './modelo';

const hoyTexto = (): string =>
  new Date().toLocaleDateString('es-BO', {
    timeZone: 'America/La_Paz',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

export const descargarExcelReporte = async (m: ModeloReporte): Promise<void> => {
  const { crearXlsx, descargarBlob } = await import('../../utils/xlsx');
  const filaExcel = (celdas: CeldaReporte[]) =>
    celdas.map((c, i) => (c !== null && m.columnas[i].tipo === 'fecha' && typeof c === 'string' ? c.slice(0, 10) : c));
  const blob = crearXlsx([
    {
      nombre: 'Detalle',
      columnas: m.columnas.map((c) => ({
        titulo: c.titulo,
        tipo: c.tipo === 'entero' ? 'entero' : c.tipo === 'decimal' || c.tipo === 'bs' ? 'bs' : 'texto',
        ajustar: !!c.lineas,
        ancho:
          c.ancho ??
          (c.lineas
            ? 46
            : esNumerica(c.tipo)
              ? 13
              : c.tipo === 'fecha'
                ? 12
                : Math.max(14, Math.round((c.peso ?? 2) * 9))),
      })),
      filas: [...m.filas.map((f) => filaExcel(f.celdas)), ...(m.totales ? [filaExcel(m.totales)] : [])],
    },
    {
      nombre: 'Resumen',
      columnas: [
        { titulo: 'Concepto', ancho: 34 },
        { titulo: 'Valor', ancho: 28 },
      ],
      filas: [
        [m.titulo, ''],
        ['Período', m.periodo],
        ...m.filtros.map((f) => [f, ''] as [string, string]),
        ['', ''],
        ...m.resumen.map((r) => [r.etiqueta, r.valor] as [string, string]),
        ['Filas del detalle', String(m.filas.length)],
        ['Generado el', hoyTexto()],
      ],
    },
  ]);
  descargarBlob(blob, `${m.archivo}.xlsx`);
};

type Color = [number, number, number];
const VERDE: Color = [6, 64, 43];
const VERDE_SUAVE: Color = [190, 214, 202];
const TEXTO: Color = [30, 36, 33];
const GRIS: Color = [100, 110, 105];
const LINEA: Color = [221, 227, 223];
const FONDO: Color = [244, 247, 245];

export const descargarPdfReporte = async (m: ModeloReporte): Promise<void> => {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'landscape' });
  const W = 297;
  const H = 210;
  const M = 10;
  const AN = W - M * 2;

  const texto = (
    s: string,
    x: number,
    y: number,
    o: { t?: number; b?: boolean; c?: Color; a?: 'left' | 'right' | 'center' } = {},
  ) => {
    doc.setFont('helvetica', o.b ? 'bold' : 'normal');
    doc.setFontSize(o.t ?? 8);
    const c = o.c ?? TEXTO;
    doc.setTextColor(c[0], c[1], c[2]);
    doc.text(s, x, y, { align: o.a ?? 'left' });
  };
  const relleno = (c: Color) => doc.setFillColor(c[0], c[1], c[2]);
  const cortar = (s: string, ancho: number, t: number, b = false): string => {
    doc.setFont('helvetica', b ? 'bold' : 'normal');
    doc.setFontSize(t);
    if (doc.getTextWidth(s) <= ancho) return s;
    let x = s;
    while (x.length > 1 && doc.getTextWidth(`${x}…`) > ancho) x = x.slice(0, -1);
    return `${x.trimEnd()}…`;
  };

  const pesos = m.columnas.map(
    (c) => c.peso ?? (c.tipo === 'bs' ? 1.5 : esNumerica(c.tipo) ? 1.3 : c.tipo === 'fecha' ? 1.4 : 2),
  );
  const total = pesos.reduce((s, p) => s + p, 0);
  let ws = pesos.map((p) => (AN * p) / total);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.4);
  const minimos = m.columnas.map(
    (c) =>
      Math.max(
        ...c.titulo
          .toUpperCase()
          .split(/\s+/)
          .map((w) => doc.getTextWidth(w)),
      ) + 3.2,
  );
  for (let k = 0; k < 6; k++) {
    const falta = ws.reduce((s, w, i) => s + Math.max(0, minimos[i] - w), 0);
    if (falta < 0.01) break;
    const holgura = ws.map((w, i) => Math.max(0, w - minimos[i]));
    const total = holgura.reduce((a, b) => a + b, 0);
    if (total <= 0) break;
    ws = ws.map((w, i) => (w < minimos[i] ? minimos[i] : w - (falta * holgura[i]) / total));
  }
  const xs: number[] = [];
  ws.reduce((x, w) => (xs.push(x), x + w), M);
  const der = m.columnas.map((c) => esNumerica(c.tipo));
  const tam = m.columnas.length > 11 ? 6.4 : m.columnas.length > 8 ? 6.9 : 7.4;

  let y = M;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.4);
  const titulos = m.columnas.map((c, i) =>
    (doc.splitTextToSize(c.titulo.toUpperCase(), ws[i] - 3) as string[]).slice(0, 2),
  );
  const altoEnc = titulos.some((t) => t.length > 1) ? 9.5 : 7.5;
  const encabezado = () => {
    relleno(VERDE);
    doc.rect(M, y, AN, altoEnc, 'F');
    titulos.forEach((t, i) => {
      t.forEach((linea, k) =>
        texto(linea, der[i] ? xs[i] + ws[i] - 1.5 : xs[i] + 1.5, y + (t.length > 1 ? 3.9 : 4.9) + k * 3.2, {
          t: 6.4,
          b: true,
          c: [255, 255, 255],
          a: der[i] ? 'right' : 'left',
        }),
      );
    });
    y += altoEnc;
  };

  relleno(VERDE);
  doc.roundedRect(M, y, AN, 21, 3, 3, 'F');
  texto(m.titulo, M + 6, y + 9.5, { t: 16, b: true, c: [255, 255, 255] });
  const sub = [m.periodo, `${m.filas.length} ${m.filas.length === 1 ? 'fila' : 'filas'}`, ...m.filtros].join(' · ');
  texto(cortar(sub, AN - 12, 8.5), M + 6, y + 16.5, { t: 8.5, c: VERDE_SUAVE });
  y += 26;

  const res = m.resumen.slice(0, 8);
  if (res.length) {
    const cw = Math.min(40, (AN - 2 * (res.length - 1)) / res.length);
    res.forEach((r, i) => {
      const cx = M + (cw + 2) * i;
      relleno(FONDO);
      doc.setDrawColor(LINEA[0], LINEA[1], LINEA[2]);
      doc.setLineWidth(0.25);
      doc.roundedRect(cx, y, cw, 13, 2, 2, 'FD');
      texto(cortar(r.valor, cw - 5, 11, true), cx + 3, y + 7, { t: 11, b: true });
      texto(cortar(r.etiqueta, cw - 5, 7), cx + 3, y + 11, { t: 7, c: GRIS });
    });
    y += 18;
  }

  encabezado();
  const alto = 6.2;
  const salto = 3;
  if (!m.filas.length) texto('No hay datos con estos filtros.', M + 2, y + 8, { t: 9, c: GRIS });
  const preparar = (celdas: CeldaReporte[], negrita?: boolean) => {
    const partes = celdas.map((c, i) => {
      const t = textoCelda(c, m.columnas[i].tipo).replace(/→/g, '›');
      const max = m.columnas[i].lineas ?? 1;
      if (max <= 1 || !t) return [cortar(t, ws[i] - 3, tam, negrita)];
      doc.setFont('helvetica', negrita ? 'bold' : 'normal');
      doc.setFontSize(tam);
      let l = doc.splitTextToSize(t, ws[i] - 3) as string[];
      if (l.length > max) {
        l = l.slice(0, max);
        l[max - 1] = cortar(`${l[max - 1]}…`, ws[i] - 3, tam, negrita);
      }
      return l;
    });
    const n = Math.max(1, ...partes.map((p) => p.length));
    return { partes, h: alto + (n - 1) * salto };
  };
  const dibujarFila = (
    pr: { partes: string[][]; h: number },
    n: number,
    o: { negrita?: boolean; atenuada?: boolean },
  ) => {
    if (n % 2 === 1 && !o.negrita) {
      relleno(FONDO);
      doc.rect(M, y, AN, pr.h, 'F');
    }
    if (o.negrita) {
      relleno([228, 236, 231]);
      doc.rect(M, y, AN, pr.h, 'F');
    }
    pr.partes.forEach((lineas, i) => {
      lineas.forEach((s, k) =>
        texto(s, der[i] ? xs[i] + ws[i] - 1.5 : xs[i] + 1.5, y + 4.2 + k * salto, {
          t: tam,
          b: o.negrita,
          c: o.atenuada ? [150, 155, 152] : TEXTO,
          a: der[i] ? 'right' : 'left',
        }),
      );
    });
    doc.setDrawColor(LINEA[0], LINEA[1], LINEA[2]);
    doc.setLineWidth(0.1);
    doc.line(M, y + pr.h, M + AN, y + pr.h);
    y += pr.h;
  };
  m.filas.forEach((f, n) => {
    const pr = preparar(f.celdas);
    if (y + pr.h > H - 12) {
      doc.addPage();
      y = M;
      encabezado();
    }
    dibujarFila(pr, n, { atenuada: f.anulada });
  });
  if (m.totales) {
    const pr = preparar(m.totales, true);
    if (y + pr.h > H - 12) {
      doc.addPage();
      y = M;
      encabezado();
    }
    dibujarFila(pr, 0, { negrita: true });
  }

  const paginas = doc.getNumberOfPages();
  for (let p = 1; p <= paginas; p++) {
    doc.setPage(p);
    texto(
      `${m.titulo} · ${fechaDMA(new Date().toLocaleDateString('en-CA', { timeZone: 'America/La_Paz' }))}`,
      M,
      H - 5,
      { t: 7, c: GRIS },
    );
    texto(`${p} / ${paginas}`, W - M, H - 5, { t: 7, c: GRIS, a: 'right' });
  }
  doc.save(`${m.archivo}.pdf`);
};

import { jsPDF } from 'jspdf';
import { formatFechaHoraTexto, hoyISO, horaAhora } from '../../../utils/fecha';
import { GRIS_CAJA, SUAVE, TEXTO, VERDE } from '../reportePdfBase';
import { ESTADOS_FILA, fechaCorta } from './formato';
import type { FilaDetalleCamioneta } from './types';

/** Columnas del PDF (suman 277 mm: A4 horizontal con márgenes de 10 mm) */
const COLUMNAS: { titulo: string; ancho: number; valor: (f: FilaDetalleCamioneta, i: number) => string }[] = [
  { titulo: 'N°', ancho: 8, valor: (_f, i) => String(i + 1) },
  { titulo: 'Comercial', ancho: 28, valor: (f) => f.comercial || '—' },
  { titulo: 'Placa', ancho: 20, valor: (f) => f.placa },
  { titulo: 'Estado', ancho: 24, valor: (f) => ESTADOS_FILA[f.estado_clave].texto },
  { titulo: 'Detalle', ancho: 50, valor: (f) => [...f.trabajos, f.nota_comercial].filter(Boolean).join('\n') || '—' },
  { titulo: 'Taller', ancho: 26, valor: (f) => f.taller || '—' },
  { titulo: 'Ingreso', ancho: 20, valor: (f) => (f.fecha_ingreso ? `${fechaCorta(f.fecha_ingreso)}${f.hora_ingreso ? `\n${f.hora_ingreso}` : ''}` : '—') },
  { titulo: 'Entrega', ancho: 20, valor: (f) => (f.fecha_entrega ? fechaCorta(f.fecha_entrega) : '—') },
  { titulo: 'Observaciones', ancho: 38, valor: (f) => f.observaciones || '—' },
  { titulo: 'Se quedó en', ancho: 43, valor: (f) => f.se_quedo_en || '—' },
];

/** PDF horizontal "Detalles de camionetas" con la fecha de descarga y la tabla */
export const generarReporteDetalleCamionetasPdf = (filas: FilaDetalleCamioneta[]): void => {
  const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'landscape' });
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const M = 10;
  const LINEA = 3.8;
  const PAD = 2;
  let y = 0;

  const encabezadoTabla = () => {
    doc.setFillColor(...VERDE);
    doc.rect(M, y, W - 2 * M, 8, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(255, 255, 255);
    let x = M;
    COLUMNAS.forEach((c) => {
      doc.text(c.titulo, x + PAD, y + 5.2);
      x += c.ancho;
    });
    y += 8;
  };

  // Cabecera de la primera página
  doc.setFillColor(...VERDE);
  doc.rect(0, 0, W, 22, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('Detalles de camionetas', M, 14);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(`Fecha de descarga: ${formatFechaHoraTexto(hoyISO(), horaAhora())}`, W - M, 14, { align: 'right' });
  y = 28;
  encabezadoTabla();

  filas.forEach((f, i) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    const celdas = COLUMNAS.map((c) => doc.splitTextToSize(c.valor(f, i), c.ancho - 2 * PAD) as string[]);
    const alto = Math.max(...celdas.map((l) => l.length)) * LINEA + 2 * PAD;

    if (y + alto > H - 12) {
      doc.addPage();
      y = 12;
      encabezadoTabla();
    }
    if (i % 2 === 1) {
      doc.setFillColor(...GRIS_CAJA);
      doc.rect(M, y, W - 2 * M, alto, 'F');
    }
    let x = M;
    celdas.forEach((lineas, c) => {
      doc.setFont('helvetica', c === 2 ? 'bold' : 'normal');
      doc.setTextColor(...TEXTO);
      doc.text(lineas, x + PAD, y + PAD + 2.6);
      x += COLUMNAS[c].ancho;
    });
    doc.setDrawColor(215, 217, 222);
    doc.line(M, y + alto, W - M, y + alto);
    y += alto;
  });

  if (!filas.length) {
    doc.setTextColor(...SUAVE);
    doc.text('No hay camionetas en trámite ni en el taller.', M, y + 8);
  }

  // Pie con numeración
  const paginas = doc.getNumberOfPages();
  for (let p = 1; p <= paginas; p++) {
    doc.setPage(p);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...SUAVE);
    doc.text(`${p} / ${paginas}`, W - M, H - 5, { align: 'right' });
  }

  doc.save(`detalle-camionetas-${hoyISO()}.pdf`);
};

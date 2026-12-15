import { jsPDF } from 'jspdf';
import { formatFechaHoraTexto } from '../../../utils/fecha';
import type { SolicitudMantenimiento } from './types';

/**
 * PDF "Solicitud de Mantenimiento y Reparación de vehículo", igual a la hoja en papel
 * (sin ID único). El operador lo imprime y consigue la firma de aprobación.
 */

const GRIS_BANDA: [number, number, number] = [123, 127, 135];
const GRIS_CAJA: [number, number, number] = [236, 237, 240];
const GRIS_LINEA: [number, number, number] = [190, 192, 198];
const TEXTO: [number, number, number] = [30, 30, 34];
const SUAVE: [number, number, number] = [90, 92, 100];

/** Carga una imagen pública como data URL para incrustarla en el PDF */
const cargarImagen = (src: string): Promise<string | null> =>
  new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = img.naturalWidth;
      c.height = img.naturalHeight;
      c.getContext('2d')?.drawImage(img, 0, 0);
      resolve(c.toDataURL('image/png'));
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });

const fechaLarga = (iso: string) => {
  const d = new Date(iso);
  const t = d.toLocaleDateString('es-BO', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
  return t.charAt(0).toUpperCase() + t.slice(1);
};

const construirSolicitudPdf = async (s: SolicitudMantenimiento): Promise<jsPDF> => {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const W = doc.internal.pageSize.getWidth();
  const M = 16;

  // ── Banda superior con logo y título ──
  doc.setFillColor(...GRIS_BANDA);
  doc.rect(0, 0, W, 48, 'F');
  const logo = await cargarImagen('/images/logo/greenfield-blanco.png');
  if (logo) doc.addImage(logo, 'PNG', M, 9, 30, 28.5);
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('Solicitud de Mantenimiento y Reparación de vehículo', 58, 22);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(fechaLarga(s.created_at), 58, 30);

  const etiqueta = (t: string, x: number, y: number) => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(...TEXTO);
    doc.text(t, x, y);
  };
  const caja = (t: string, x: number, y: number, minimo = 20) => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    const ancho = Math.max(minimo, doc.getTextWidth(t) + 6);
    doc.setFillColor(...GRIS_CAJA);
    doc.roundedRect(x, y - 5, ancho, 8, 1, 1, 'F');
    doc.setTextColor(...TEXTO);
    doc.text(t, x + 3, y);
  };

  // ── Datos principales ──
  const C2 = 106; // segunda columna
  let y = 64;
  etiqueta('Nombre del colaborador:', M, y);
  caja(s.comercial.toUpperCase(), 62, y, 80);

  y += 14;
  etiqueta('Placa del vehículo', M, y);
  caja(s.placa, 62, y, 38);
  etiqueta('Kilometraje', C2, y);
  caja(s.kilometraje.toLocaleString('es-BO').replace(/\./g, ''), 150, y, 30);

  y += 14;
  etiqueta('Que servicio requiere', M, y - 2);
  etiqueta('programar:', M, y + 3);
  let yy = y;
  if (s.es_rutinario) { caja('Mantenimiento rutinario', 62, yy, 46); yy += 10; }
  if (s.es_reparacion) caja('Reparación', 62, yy, 26);
  etiqueta('Proveedores donde va a', C2, y - 2);
  etiqueta('realizar el servicio:', C2, y + 3);
  caja(s.taller || '—', 150, y, 30);

  y = Math.max(yy, y) + 16;
  etiqueta('Seleccione la fecha y hora en la que desea agendar', M, y);
  const agenda = s.fecha_agenda
    ? formatFechaHoraTexto(s.fecha_agenda, s.hora_agenda_inicio) + (s.hora_agenda_fin ? ` - ${s.hora_agenda_fin}` : '')
    : '';
  doc.setFont('helvetica', 'normal');
  doc.text(agenda || '____ / ____ / ________      ____ : ____', 106, y);

  // ── Observaciones ──
  y += 14;
  etiqueta('Observaciones:', M, y);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  y += 6;
  const lineas: string[] = [];
  (s.detalles || []).forEach((d) => lineas.push(d.nota ? `${d.nombre} — ${d.nota}` : d.nombre || ''));
  (s.observaciones || '').split('\n').map((x) => x.trim()).filter(Boolean).forEach((x) => lineas.push(x));
  (lineas.length ? lineas : ['—']).slice(0, 16).forEach((l) => {
    doc.text(doc.splitTextToSize(l, W - 2 * M)[0] as string, M + 1, y);
    y += 4.6;
  });

  // ── Última solicitud ──
  y = Math.max(y + 6, 156);
  doc.setDrawColor(...GRIS_LINEA);
  doc.line(M - 4, y, W, y);
  y += 9;
  etiqueta('Última solicitud:', M - 2, y);
  y += 6;
  doc.setFillColor(...GRIS_CAJA);
  doc.rect(M - 4, y, W - M + 4, 8, 'F');
  const cols = [M + 4, 78, 118, 158];
  ['Servicio', 'Kilometraje', 'Proveedor', 'Fecha'].forEach((t, i) => etiqueta(t, cols[i], y + 5.5));
  y += 16;
  if (s.ultima) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(...SUAVE);
    const f = s.ultima.fecha.split('-');
    [s.ultima.servicio.toUpperCase(), String(s.ultima.kilometraje), (s.ultima.proveedor || '—').toUpperCase(), `${f[2]}-${f[1]}-${f[0]}`].forEach((t, i) =>
      doc.text(doc.splitTextToSize(t, i === 0 ? 50 : 36)[0] as string, cols[i], y),
    );
  } else {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(...SUAVE);
    doc.text('Sin mantenimientos anteriores registrados', cols[0], y);
  }
  doc.setDrawColor(...GRIS_LINEA);
  doc.line(M - 4, y + 5, W, y + 5);

  // ── Aprobación ──
  y += 20;
  etiqueta('Firma para Aprobación', M - 2, y);
  doc.setDrawColor(...TEXTO);
  doc.line(70, y + 22, W - 36, y + 22);
  y += 34;
  etiqueta('Nombre y apellido:', M - 2, y);
  doc.setDrawColor(...GRIS_LINEA);
  doc.line(62, y + 1, W - 20, y + 1);
  y += 14;
  etiqueta('Fecha de aprobación:', M - 2, y);
  doc.line(62, y + 1, W - 20, y + 1);
  y += 14;
  etiqueta('Fecha y hora de reserva realizada:', M - 2, y);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...SUAVE);
  doc.text('____ / ____ / ________      ____ : ____', 100, y);

  return doc;
};

export const nombreSolicitudPdf = (s: SolicitudMantenimiento) => `Solicitud de mantenimiento - ${s.placa}.pdf`;

/** La hoja en PDF como archivo en memoria, para la vista previa y la impresión */
export const solicitudPdfBlob = async (s: SolicitudMantenimiento): Promise<Blob> => (await construirSolicitudPdf(s)).output('blob');

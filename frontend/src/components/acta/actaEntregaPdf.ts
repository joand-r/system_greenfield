import { jsPDF } from 'jspdf';
import { cargarImagenConTamano } from '../vehiculos/reportePdfBase';
import type { ActividadDetalle } from '../vehiculos/types';
import { CONDICIONES, FORMATO_ACTA, SECCIONES_FIJAS, TEXTO_CONDICIONES, TEXTO_CUSTODIA, seccionCarga } from './textosActa';
import type { SeccionActa } from './textosActa';

/**
 * Genera el PDF del Acta de Entrega de Vehículo (formato AC-ADM-01) con los datos de la entrega registrada.
 * Misma estructura que el formato de la empresa: encabezado, datos del colaborador y del vehículo, herramientas y
 * accesorios, condiciones de entrega, secciones 4 a 9 y firmas.
 */

const GRIS_CABECERA: [number, number, number] = [229, 229, 229];
const TEXTO: [number, number, number] = [20, 20, 20];
const SUAVE: [number, number, number] = [130, 130, 130];
const AZUL_CHECK: [number, number, number] = [36, 99, 235];

/** "2026-11-16" → "noviembre 16, 2026" */
const fechaActa = (iso: string) => {
  const [a, m, d] = iso.slice(0, 10).split('-').map(Number);
  const mes = new Date(a, m - 1, d).toLocaleDateString('es-BO', { month: 'long' });
  return `${mes} ${d}, ${a}`;
};

export const nombreArchivoActa = (a: Pick<ActividadDetalle, 'veh_placa' | 'placa' | 'receptor_nombre'>) =>
  `Acta de entrega ${a.veh_placa || a.placa} - ${a.receptor_nombre || ''}`.trim();

export const generarActaEntregaPdf = async (a: ActividadDetalle): Promise<Blob> => {
  const doc = new jsPDF({ unit: 'mm', format: 'letter' });
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const M = 15;
  const X_VALOR = 78;
  let y = 0;

  const fuente = (bold = false, size = 9, color = TEXTO) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setFontSize(size);
    doc.setTextColor(...color);
  };
  const texto = (t: string, x: number, bold = false, size = 9, color = TEXTO) => {
    fuente(bold, size, color);
    doc.text(t, x, y);
  };
  const pie = (pagina: number) => {
    fuente(false, 7, SUAVE);
    doc.text(FORMATO_ACTA.pie, W / 2, H - 11, { align: 'center' });
    fuente(false, 8, TEXTO);
    doc.text(String(pagina), W - M, H - 8, { align: 'right' });
  };
  const titulo = (t: string) => {
    y += 4;
    texto(t, M, true, 9.5);
    y += 6.5;
  };
  const campo = (etiqueta: string, valor: string) => {
    texto(etiqueta, M, true, 9);
    texto(valor || '—', X_VALOR, false, 9);
    y += 8.2;
  };
  /** Casilla marcada o vacía (la marca se dibuja con líneas: no depende de la fuente) */
  const casilla = (x: number, yc: number, marcada: boolean) => {
    const t = 3.6;
    doc.setLineWidth(0.25);
    if (marcada) {
      doc.setFillColor(...AZUL_CHECK);
      doc.setDrawColor(...AZUL_CHECK);
      doc.roundedRect(x, yc - t + 0.8, t, t, 0.6, 0.6, 'FD');
      doc.setDrawColor(255, 255, 255);
      doc.setLineWidth(0.5);
      doc.line(x + 0.8, yc - 1, x + 1.6, yc - 0.1);
      doc.line(x + 1.6, yc - 0.1, x + 2.9, yc - 2.5);
    } else {
      doc.setDrawColor(120, 120, 120);
      doc.roundedRect(x, yc - t + 0.8, t, t, 0.6, 0.6, 'S');
    }
    doc.setDrawColor(0, 0, 0);
  };
  const parrafo = (t: string, x = M, size = 9, ancho = W - 2 * M - (x - M)) => {
    fuente(false, size);
    const lineas = doc.splitTextToSize(t, ancho) as string[];
    doc.text(lineas, x, y);
    y += lineas.length * 4.4;
  };
  const seccion = (s: SeccionActa) => {
    titulo(s.titulo);
    if (s.intro) {
      parrafo(s.intro);
      y += 1;
    }
    (s.items || []).forEach((it) => {
      fuente(false, 9);
      doc.text('-', M + 4, y);
      parrafo(it, M + 8);
    });
    (s.parrafos || []).forEach((p) => {
      parrafo(p);
    });
    y += 2;
  };

  // ───── Página 1 ─────
  doc.setFillColor(...GRIS_CABECERA);
  doc.rect(M - 4, 10, W - 2 * M + 8, 28, 'F');
  const logo = await cargarImagenConTamano('/images/logo/greenfield-negro.png', 400);
  if (logo) {
    const alto = 20;
    doc.addImage(logo.data, 'PNG', M + 2, 14, alto * (logo.ancho / logo.alto), alto);
  }
  fuente(true, 10);
  doc.text('ACTA', W / 2 - 3, 21, { align: 'center' });
  doc.text(FORMATO_ACTA.titulo, W / 2 - 3, 30, { align: 'center' });
  fuente(false, 8.5);
  const xr = W - M - 38;
  doc.text(`Código: ${a.formato_codigo || FORMATO_ACTA.codigo}`, xr, 19);
  doc.text(`Revisión: ${a.formato_revision ?? FORMATO_ACTA.revision}`, xr, 25);
  doc.text(`Emisión: ${FORMATO_ACTA.emision}`, xr, 31);

  y = 47;
  fuente(false, 8);
  doc.text(fechaActa(a.fecha_inicio), W - M, y, { align: 'right' });

  y += 9;
  fuente(false, 9);
  doc.text('Comparecen ', M, y);
  const aComp = doc.getTextWidth('Comparecen ');
  fuente(true, 9);
  doc.text(FORMATO_ACTA.empresa, M + aComp, y);
  const aEmp = doc.getTextWidth(FORMATO_ACTA.empresa);
  fuente(false, 9);
  doc.text(' y el colaborador:', M + aComp + aEmp, y);

  y += 10;
  campo('Nombre completo:', a.receptor_nombre || '');
  campo('C.I.:', a.receptor_ci || '');
  campo('Cargo:', a.receptor_cargo || '');
  campo('Zona asignada:', a.receptor_zona || '');

  titulo('1. DATOS DEL VEHÍCULO');
  campo('Placa:', a.veh_placa || a.placa);
  campo('Modelo:', (a.veh_modelo || '').toUpperCase());
  campo('Tipo:', a.veh_tipo || '');
  campo('Año:', a.veh_anho ? String(a.veh_anho) : '');
  campo('N° de chasis:', a.veh_chasis || '');
  campo('Kilometraje al momento de la entrega:', String(a.kilometraje));

  titulo('2. HERRAMIENTAS, ACCESORIOS Y DOCUMENTOS');
  // Casillas en filas, con salto de línea cuando no caben
  let x = M;
  (a.accesorios || []).forEach((it) => {
    fuente(false, 8.5);
    const ancho = 3.6 + 2 + doc.getTextWidth(it.nombre) + 7;
    if (x + ancho > W - M) {
      x = M;
      y += 7;
    }
    casilla(x, y, it.tiene);
    texto(it.nombre, x + 5.6, false, 8.5);
    x += ancho;
  });
  y += 10;
  parrafo(TEXTO_CUSTODIA);

  titulo('3. CONDICIONES DE ENTREGA');
  parrafo(TEXTO_CONDICIONES);
  y += 1.5;
  x = M;
  CONDICIONES.forEach((c) => {
    fuente(false, 8.5);
    const ancho = 3.6 + 2 + doc.getTextWidth(c.texto) + 8;
    casilla(x, y, !!a[c.clave]);
    texto(c.texto, x + 5.6, false, 8.5);
    x += ancho;
  });
  y += 9;
  texto('Observaciones:', M, true, 9);
  y += 5.5;
  parrafo(a.observaciones?.trim() || 'Ninguna');
  pie(1);

  // ───── Página 2 ─────
  doc.addPage();
  y = 22;
  y -= 4;
  seccion(seccionCarga(a.capacidad_carga_kg || 0));
  SECCIONES_FIJAS.forEach(seccion);

  // Firmas
  y = Math.max(y + 14, 190);
  const xl = M + 4;
  const xd = W / 2 + 8;
  texto('Por ' + FORMATO_ACTA.empresa, xl, true, 9);
  texto('EL COLABORADOR', xd, true, 9);
  y += 24;
  doc.setDrawColor(90, 90, 90);
  doc.setLineWidth(0.3);
  doc.line(xl, y - 3, xl + 62, y - 3);
  doc.line(xd, y - 3, xd + 74, y - 3);
  y += 3;
  texto(a.firmante_nombre || FORMATO_ACTA.firmante.nombre, xl, false, 9);
  texto('Nombre completo:', xd, true, 9);
  texto(a.receptor_nombre || '', xd + 29, false, 9);
  y += 5.5;
  texto(a.firmante_cargo || FORMATO_ACTA.firmante.cargo, xl, false, 9);
  texto('C.I.:', xd, true, 9);
  texto(a.receptor_ci || '', xd + 29, false, 9);
  pie(2);

  return doc.output('blob');
};

/** Descarga el acta como archivo PDF */
export const descargarActaEntregaPdf = async (a: ActividadDetalle): Promise<void> => {
  const blob = await generarActaEntregaPdf(a);
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = `${nombreArchivoActa(a)}.pdf`;
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

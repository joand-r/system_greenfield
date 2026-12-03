import { jsPDF } from 'jspdf';
import { formatFechaHoraTexto } from '../../utils/fecha';
import { TIPOS_ACTIVIDAD } from './tipos';
import type { ActividadDetalle, VehiculoControl } from './types';
import { GRIS_CAJA, SUAVE, TEXTO, VERDE, cargarImagen, cargarImagenConTamano, km } from './reportePdfBase';

/** Una actividad elegida para el reporte y las fotos que se quieren mostrar de ella */
export interface ItemReportePersonalizado {
  actividad: ActividadDetalle;
  fotosUrl: string[];
}

/** Rótulo corto de una actividad: "Revisión 11-01-2026, Angel Suarez" */
export const rotuloActividad = (a: Pick<ActividadDetalle, 'tipo' | 'fecha_inicio' | 'comercial'>): string => {
  const tipo = TIPOS_ACTIVIDAD.find((t) => t.value === a.tipo)?.label || a.tipo;
  return `${tipo} ${a.fecha_inicio.split('-').reverse().join('-')}${a.comercial ? `, ${a.comercial}` : ''}`;
};

/** PDF con solo las actividades elegidas, cada una con las imágenes que se escogieron */
export const generarReportePersonalizadoPdf = async (v: VehiculoControl, items: ItemReportePersonalizado[]): Promise<void> => {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const M = 14;
  const ANCHO = W - 2 * M;
  let y = 0;

  const asegurar = (alto: number) => {
    if (y + alto > H - 16) {
      doc.addPage();
      y = 18;
    }
  };
  const linea = (t: string, x: number, bold = false, size = 9, color = TEXTO) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setFontSize(size);
    doc.setTextColor(...color);
    doc.text(t, x, y);
  };

  // Banda superior
  doc.setFillColor(...VERDE);
  doc.rect(0, 0, W, 38, 'F');
  const logo = await cargarImagen('/images/logo/greenfield-blanco.png');
  if (logo) doc.addImage(logo, 'PNG', M, 7, 24, 23);
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('Reporte personalizado', 44, 18);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(`${v.placa} · ${v.nombre}`, 44, 25);
  doc.setFontSize(8.5);
  doc.text(`Generado el ${new Date().toLocaleDateString('es-BO', { year: 'numeric', month: 'long', day: 'numeric' })}`, 44, 31);
  y = 50;

  for (const { actividad: a, fotosUrl } of items) {
    asegurar(30);
    doc.setFillColor(...GRIS_CAJA);
    doc.rect(M, y, ANCHO, 8, 'F');
    y += 5.5;
    linea(`Actividad: ${rotuloActividad(a)}`, M + 3, true, 10);
    y += 7;

    const filas: [string, string][] = [
      ['Código', a.codigo],
      ['Fecha', formatFechaHoraTexto(a.fecha_inicio, a.hora_inicio)],
    ];
    if (a.tipo === 'INCIDENCIA' && a.comercial) filas.push(['Persona', a.comercial]);
    if (a.tipo !== 'INCIDENCIA') filas.push(['Kilometraje', km(a.kilometraje)]);
    if (a.taller) filas.push(['Taller', a.taller]);
    if (a.detalles?.length) filas.push(['Servicios', a.detalles.map((d) => (d.nota ? `${d.nombre} (${d.nota})` : d.nombre)).join(', ')]);
    if (a.motivo) filas.push([a.tipo === 'INCIDENCIA' ? 'Descripción' : 'Motivo', a.motivo]);
    if (a.observacion) filas.push(['Observación', a.observacion]);
    if (a.tipo === 'MANTENIMIENTO') {
      if (a.factura_monto != null) filas.push(['Factura', `Bs ${Number(a.factura_monto).toLocaleString('es-BO')}`]);
      if (a.validacion) filas.push(['Validación', a.validacion === 'VALIDADO' ? 'Validado' : a.validacion === 'OBSERVADO' ? 'Observado' : 'Pendiente']);
    }
    filas.forEach(([et, val]) => {
      doc.setFontSize(8.5);
      doc.setFont('helvetica', 'bold');
      const aEt = doc.getTextWidth(`${et}: `);
      doc.setFont('helvetica', 'normal');
      const lineas = doc.splitTextToSize(val || '—', ANCHO - aEt - 8) as string[];
      asegurar(lineas.length * 4.2 + 1);
      linea(`${et}: `, M + 3, true, 8.5, SUAVE);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(...TEXTO);
      doc.text(lineas, M + 3 + aEt, y);
      y += lineas.length * 4.2;
    });
    y += 3;

    // Imágenes elegidas: dos por fila, respetando proporción
    const imagenes = (await Promise.all(fotosUrl.map((u) => cargarImagenConTamano(u, 1200, 'jpeg')))).filter(Boolean) as NonNullable<Awaited<ReturnType<typeof cargarImagenConTamano>>>[];
    if (fotosUrl.length && imagenes.length < fotosUrl.length) {
      asegurar(6);
      linea(`${fotosUrl.length - imagenes.length} imagen(es) no se pudieron cargar.`, M + 3, false, 8, SUAVE);
      y += 5;
    }
    const COL = (ANCHO - 4) / 2;
    const MAX_ALTO = 70;
    for (let i = 0; i < imagenes.length; i += 2) {
      const par = imagenes.slice(i, i + 2).map((im) => {
        const k = Math.min(COL / im.ancho, MAX_ALTO / im.alto);
        return { im, w: im.ancho * k, h: im.alto * k };
      });
      const alto = Math.max(...par.map((p) => p.h));
      asegurar(alto + 4);
      par.forEach((p, j) => doc.addImage(p.im.data, 'JPEG', M + j * (COL + 4), y, p.w, p.h));
      y += alto + 4;
    }
    y += 6;
  }

  const n = doc.getNumberOfPages();
  for (let i = 1; i <= n; i++) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...SUAVE);
    doc.text(`Reporte personalizado ${v.placa}`, M, H - 8);
    doc.text(`Página ${i} de ${n}`, W - M - 22, H - 8);
  }
  doc.save(`Reporte-personalizado-${v.placa}.pdf`);
};

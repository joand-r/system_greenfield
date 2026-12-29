import { jsPDF } from 'jspdf';
import { formatFechaHoraTexto } from '../../utils/fecha';
import { ESTADO_SOLICITUD } from './solicitudes/estados';
import type { SolicitudMantenimiento } from './solicitudes/types';
import { TIPOS_ACTIVIDAD } from './tipos';
import type { ActividadDetalle, VehiculoControl } from './types';
import type { LecturaVehiculo } from '../../services/vehiculos/kilometraje.service';
import { fechaCorta } from '../recepcion/fechas';
import { GRIS_CAJA, SUAVE, TEXTO, VERDE, cargarImagen, km } from './reportePdfBase';

const SITUACION: Record<string, string> = {
  DISPONIBLE: 'Disponible',
  ASIGNADO: 'Asignado',
  EN_PRESTAMO: 'En préstamo',
  EN_TALLER: 'En taller',
};
const ESTADO: Record<string, string> = { EN_CURSO: 'En curso', FINALIZADA: 'Finalizada', ANULADA: 'Anulada' };
const MAX_CARGAS_PDF = 60;
const DANIO: Record<string, string> = { PUBLICO: 'Público', PRIVADO: 'Privado', AMBOS: 'Público y privado' };

export const generarReporteVehiculoPdf = async (
  v: VehiculoControl,
  actividades: ActividadDetalle[],
  solicitudes: SolicitudMantenimiento[],
  cargas: LecturaVehiculo[] = [],
): Promise<void> => {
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
  const texto = (t: string, x: number, bold = false, size = 9, color = TEXTO) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setFontSize(size);
    doc.setTextColor(...color);
    doc.text(t, x, y);
  };
  const dato = (et: string, val: string, x = M + 3) => {
    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'bold');
    const aEt = doc.getTextWidth(`${et}: `);
    doc.setFont('helvetica', 'normal');
    const lineas = doc.splitTextToSize(val || '—', W - M - x - aEt - 2) as string[];
    asegurar(lineas.length * 4.2 + 1);
    texto(`${et}: `, x, true, 8.5, SUAVE);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...TEXTO);
    doc.text(lineas, x + aEt, y);
    y += lineas.length * 4.2;
  };

  doc.setFillColor(...VERDE);
  doc.rect(0, 0, W, 38, 'F');
  const logo = await cargarImagen('/images/logo/greenfield-blanco.png');
  if (logo) doc.addImage(logo, 'PNG', M, 7, 24, 23);
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('Reporte de camioneta', 44, 18);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(`${v.placa} · ${v.nombre}`, 44, 25);
  doc.setFontSize(8.5);
  doc.text(
    `Generado el ${new Date().toLocaleDateString('es-BO', { year: 'numeric', month: 'long', day: 'numeric' })}`,
    44,
    31,
  );

  y = 50;
  texto('Datos del vehículo', M, true, 11, VERDE);
  y += 3;
  doc.setFillColor(...GRIS_CAJA);
  doc.roundedRect(M, y, ANCHO, 30, 2, 2, 'F');
  y += 7;
  const col2 = M + ANCHO / 2;
  const fila = (a: [string, string], b: [string, string]) => {
    [a, b].forEach(([et, val], i) => {
      const x = i === 0 ? M + 4 : col2;
      texto(`${et}:`, x, true, 8.5, SUAVE);
      texto(val || '—', x + 27, false, 8.5);
    });
    y += 6;
  };
  fila(['Placa', v.placa], ['Código', v.codigo]);
  fila(['Modelo', v.modelo || v.nombre], ['Color / año', [v.color, v.anho].filter(Boolean).join(' · ')]);
  fila(['Situación', SITUACION[v.situacion] || v.situacion], ['Kilometraje', km(v.kilometraje_actual)]);
  fila(['Responsable', v.comercial_actual || 'Sin asignar'], ['Lugar', v.lugar || '']);
  y += 8;

  texto('Resumen del historial', M, true, 11, VERDE);
  y += 6;
  const conteo = TIPOS_ACTIVIDAD.map(
    (t) => `${t.label}: ${actividades.filter((a) => a.tipo === t.value && a.estado !== 'ANULADA').length}`,
  );
  conteo.push(`Solicitudes: ${solicitudes.length}`);
  conteo.push(`Cargas de combustible: ${cargas.length}`);
  texto(conteo.join('     '), M + 1, false, 9);
  y += 10;

  texto(`Actividades (${actividades.length})`, M, true, 11, VERDE);
  y += 5;
  if (actividades.length === 0) {
    texto('Este vehículo todavía no tiene actividades registradas.', M + 1, false, 9, SUAVE);
    y += 8;
  }
  actividades.forEach((a) => {
    asegurar(24);
    const info = TIPOS_ACTIVIDAD.find((t) => t.value === a.tipo);
    doc.setFillColor(...GRIS_CAJA);
    doc.rect(M, y, ANCHO, 7, 'F');
    y += 5;
    texto(`${a.codigo} · ${info?.label || a.tipo}`, M + 3, true, 9.5);
    const est = ESTADO[a.estado] || a.estado;
    doc.setFont('helvetica', 'bold');
    doc.text(est, W - M - 3 - doc.getTextWidth(est), y);
    y += 6;

    const inicio = formatFechaHoraTexto(a.fecha_inicio, a.hora_inicio);
    const fin = a.fecha_fin ? formatFechaHoraTexto(a.fecha_fin, a.hora_fin) : '';
    dato(a.tipo === 'REVISION' || a.tipo === 'SINIESTRO' || a.tipo === 'INCIDENCIA' ? 'Fecha' : 'Inicio', inicio);
    if (fin) dato('Fin', fin);
    if (a.tipo !== 'INCIDENCIA')
      dato('Kilometraje', km(a.kilometraje) + (a.km_devolucion ? ` (devolución ${km(a.km_devolucion)})` : ''));
    if (a.comercial)
      dato(
        a.tipo === 'TRASPASO'
          ? 'De'
          : a.tipo === 'ENTREGA'
            ? 'Entregada a'
            : a.tipo === 'BAJA'
              ? 'Devuelta por'
              : 'Persona',
        a.comercial,
      );
    if (a.comercial_nuevo) dato('Pasa a', a.comercial_nuevo);
    if (a.motivo) dato(a.tipo === 'INCIDENCIA' ? 'Descripción' : 'Motivo', a.motivo);

    if (a.tipo === 'MANTENIMIENTO') {
      dato('Taller', a.taller || '');
      if (a.detalles?.length)
        dato('Servicios', a.detalles.map((d) => (d.nota ? `${d.nombre} (${d.nota})` : d.nombre)).join(', '));
      if (a.observacion) dato('Observación', a.observacion);
      if (a.validacion)
        dato(
          'Validación',
          a.validacion === 'VALIDADO' ? 'Validado' : a.validacion === 'OBSERVADO' ? 'Observado' : 'Pendiente',
        );
      if (a.factura_monto != null) dato('Factura', `Bs ${Number(a.factura_monto).toLocaleString('es-BO')}`);
    }
    if (a.tipo === 'REVISION' && a.accesorios?.length) {
      const faltan = a.accesorios.filter((x) => !x.tiene).map((x) => x.nombre);
      dato('Accesorios', faltan.length ? `Faltan: ${faltan.join(', ')}` : 'Completos');
    }
    if (a.tipo === 'SINIESTRO') {
      dato('Lugar', a.lugar || '');
      dato(
        'Conductor',
        `${a.conductor || a.comercial || ''}${a.conductor_licencia ? ` · Lic. ${a.conductor_licencia}` : ''}`,
      );
      if (a.danio_tercero)
        dato(
          'Daño a tercero',
          `${a.danio_tipo ? DANIO[a.danio_tipo] : 'Sí'}${a.danio_descripcion ? ` — ${a.danio_descripcion}` : ''}`,
        );
      (a.terceros || []).forEach((t, i) =>
        dato(`Tercero ${i + 1}`, `${t.conductor_nombre} · Lic. ${t.licencia} · Placa ${t.placa}`),
      );
    }
    if (a.total_fotos) dato('Fotos', String(a.total_fotos));
    y += 4;
  });

  if (solicitudes.length) {
    asegurar(20);
    y += 2;
    texto(`Solicitudes de mantenimiento (${solicitudes.length})`, M, true, 11, VERDE);
    y += 6;
    solicitudes.forEach((s) => {
      const servicio = [s.es_rutinario && 'Rutinario', s.es_reparacion && 'Reparación'].filter(Boolean).join(' y ');
      asegurar(12);
      texto(`${s.codigo} · ${ESTADO_SOLICITUD[s.estado].label}`, M + 3, true, 9);
      y += 4.5;
      dato('Detalle', `${s.comercial} · ${servicio}${s.taller ? ` · ${s.taller}` : ''}`);
      if (s.fecha_agenda) dato('Agenda', formatFechaHoraTexto(s.fecha_agenda, s.hora_agenda_inicio));
      y += 2.5;
    });
  }

  if (cargas.length) {
    asegurar(24);
    y += 2;
    texto(`Cargas de combustible (${cargas.length})`, M, true, 11, VERDE);
    y += 5;
    const recorrido = cargas.reduce((t, c) => t + (c.estado === 'VALIDA' ? (c.recorridos ?? 0) : 0), 0);
    texto(`Recorrido entre cargas: ${km(recorrido)}`, M + 1, false, 9, SUAVE);
    y += 6;
    const columnas = [M + 3, M + 32, M + 66, M + 98];
    const encabezado = () => {
      doc.setFillColor(...GRIS_CAJA);
      doc.rect(M, y - 4, ANCHO, 6.5, 'F');
      ['Fecha', 'Km', 'Recorrido', 'Responsable'].forEach((t, i) => texto(t, columnas[i], true, 8.5));
      y += 5.5;
    };
    encabezado();
    cargas.slice(0, MAX_CARGAS_PDF).forEach((c) => {
      if (y + 5 > H - 16) {
        doc.addPage();
        y = 18;
        encabezado();
      }
      const porRevisar = c.estado === 'REVISAR';
      texto(fechaCorta(c.fecha), columnas[0], false, 8.5);
      texto(km(c.km), columnas[1], false, 8.5);
      texto(c.recorridos == null ? '—' : `+${km(c.recorridos)}`, columnas[2], false, 8.5);
      texto(`${c.responsable || '—'}${porRevisar ? ' (por revisar)' : ''}`.slice(0, 44), columnas[3], false, 8.5);
      y += 5;
    });
    if (cargas.length > MAX_CARGAS_PDF) {
      y += 1;
      texto(
        `Se muestran las últimas ${MAX_CARGAS_PDF}; el historial completo está en Kilometraje.`,
        M + 1,
        false,
        8,
        SUAVE,
      );
      y += 5;
    }
  }

  const n = doc.getNumberOfPages();
  for (let i = 1; i <= n; i++) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...SUAVE);
    doc.text(`Reporte ${v.placa}`, M, H - 8);
    doc.text(`Página ${i} de ${n}`, W - M - 22, H - 8);
  }

  doc.save(`Reporte-${v.placa}.pdf`);
};

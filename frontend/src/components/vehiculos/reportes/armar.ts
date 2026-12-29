import { cumpleTexto, textoFiltro, valores } from '../../reportes/filtros';
import { fechaDMA, type ColumnaReporte, type FilaReporte, type ModeloReporte } from '../../reportes/modelo';
import { ESTADO_ACTIVIDAD, ESTADO_VALIDACION, getTipoActividad, TIPOS_ACTIVIDAD } from '../tipos';
import type { ActividadResumen } from '../types';
import { detalleDe, responsableDe } from '../general/reporteGeneral';
import { ESTADOS_FILA } from './formato';
import { claveFila, type FilaDetalleCamioneta } from './types';
import type { CargaCombustible } from '../../../services/vehiculos/kilometraje.service';

export type VistaFlota = 'eventos' | 'combustible' | 'taller';

export type KmActual = Map<string, number | null>;

const COLUMNA_KM_ACTUAL: ColumnaReporte = { titulo: 'KM actual', tipo: 'entero', peso: 1.2, ancho: 12 };

const agregarKmActual = <T>(
  km: KmActual | undefined,
  columnas: ColumnaReporte[],
  filas: FilaReporte[],
  lista: T[],
  activoDe: (x: T) => string,
  despuesDeColumna: number,
) => {
  if (!km) return;
  const posicion = despuesDeColumna + 1;
  columnas.splice(posicion, 0, COLUMNA_KM_ACTUAL);
  filas.forEach((f, i) => f.celdas.splice(posicion, 0, km.get(activoDe(lista[i])) ?? null));
};

export interface FiltrosFlota {
  q: string;
  activo: string;
  tipo: string;
  estado: string;
  fase: string;
  vista: VistaFlota;
}
export const FILTROS_FLOTA_VACIOS: FiltrosFlota = {
  q: '',
  activo: '',
  tipo: '',
  estado: '',
  fase: '',
  vista: 'eventos',
};

export const VISTAS_FLOTA: { valor: VistaFlota; texto: string }[] = [
  { valor: 'eventos', texto: 'Eventos' },
  { valor: 'combustible', texto: 'Combustible' },
  { valor: 'taller', texto: 'En trámite y taller' },
];

export const OPCIONES_ESTADO_EVENTO = [
  { valor: 'EN_CURSO', texto: 'En curso' },
  { valor: 'POR_VALIDAR', texto: 'Por validar' },
  { valor: 'FINALIZADA', texto: 'Finalizados' },
  { valor: 'ANULADA', texto: 'Anulados' },
];
export const OPCIONES_ESTADO_CARGA = [
  { valor: 'VALIDA', texto: 'Válidas' },
  { valor: 'REVISAR', texto: 'Por revisar' },
];
export const OPCIONES_EVENTO = TIPOS_ACTIVIDAD.map((t) => ({ valor: t.value, texto: t.label }));
export const OPCIONES_FASE = (Object.keys(ESTADOS_FILA) as (keyof typeof ESTADOS_FILA)[]).map((k) => ({
  valor: k,
  texto: ESTADOS_FILA[k].texto,
}));

const porValidar = (a: ActividadResumen) =>
  a.tipo === 'MANTENIMIENTO' && a.validacion === 'PENDIENTE' && a.estado !== 'ANULADA' && !!a.fecha_fin;
export const estadoClave = (a: ActividadResumen): string =>
  a.estado === 'ANULADA' ? 'ANULADA' : porValidar(a) ? 'POR_VALIDAR' : a.estado;
const TEXTO_ESTADO: Record<string, string> = {
  EN_CURSO: 'En curso',
  POR_VALIDAR: 'Por validar',
  FINALIZADA: 'Finalizada',
  ANULADA: 'Anulada',
};

const hay = (q: string, ...campos: (string | null | undefined)[]) =>
  !q.trim() || campos.join(' ').toLowerCase().includes(q.trim().toLowerCase());
const periodoTexto = (desde: string, hasta: string) =>
  desde === hasta ? fechaDMA(desde) : `${fechaDMA(desde)} – ${fechaDMA(hasta)}`;
const nombresPlacas = (ids: string[], placas: Map<string, string>) => ids.map((id) => placas.get(id) ?? id);

export const armarEventos = (
  actividades: ActividadResumen[],
  f: FiltrosFlota,
  desde: string,
  hasta: string,
  placas: Map<string, string>,
  km?: KmActual,
): ModeloReporte => {
  const lista = actividades
    .filter((a) => {
      const d = (a.fecha_inicio || '').slice(0, 10);
      return (
        d >= desde &&
        d <= hasta &&
        cumpleTexto(f.activo, String(a.activo_id)) &&
        cumpleTexto(f.tipo, a.tipo) &&
        cumpleTexto(f.estado, estadoClave(a)) &&
        hay(
          f.q,
          a.placa,
          a.vehiculo,
          a.codigo,
          a.comercial,
          a.comercial_nuevo,
          a.taller,
          a.lugar,
          a.conductor,
          a.motivo,
        )
      );
    })
    .sort((a, b) => `${b.fecha_inicio}${b.hora_inicio || ''}`.localeCompare(`${a.fecha_inicio}${a.hora_inicio || ''}`));
  const columnas: ColumnaReporte[] = [
    { titulo: 'Fecha', tipo: 'fecha', peso: 1.3, ancho: 13 },
    { titulo: 'Hasta', tipo: 'fecha', peso: 1.3, ancho: 13, ocultarMovil: true },
    { titulo: 'Placa', peso: 1.2, ancho: 12 },
    { titulo: 'Vehículo', peso: 2.4, ancho: 28, ocultarMovil: true },
    {
      titulo: 'Evento',
      peso: 1.6,
      ancho: 15,
      tonos: {
        Entrega: 'ok',
        Baja: 'neutro',
        Préstamo: 'info',
        Traspaso: 'neutro',
        Revisión: 'ok',
        Mantenimiento: 'aviso',
        Siniestro: 'error',
        Incidencia: 'aviso',
      },
    },
    { titulo: 'Responsable', peso: 2.4, ancho: 28 },
    { titulo: 'Detalle', peso: 4, ancho: 46, lineas: 2, ocultarMovil: true },
    { titulo: 'Km', tipo: 'entero', peso: 1, ancho: 11, ocultarMovil: true },
    {
      titulo: 'Estado',
      peso: 1.4,
      ancho: 14,
      tonos: { 'En curso': 'info', 'Por validar': 'aviso', Finalizada: 'ok', Anulada: 'neutro' },
    },
    { titulo: 'Validación', peso: 1.3, ancho: 13, ocultarMovil: true },
  ];
  const filas: FilaReporte[] = lista.map((a) => ({
    id: String(a.id),
    anulada: a.estado === 'ANULADA' || undefined,
    celdas: [
      a.fecha_inicio,
      a.fecha_fin && a.fecha_fin !== a.fecha_inicio ? a.fecha_fin : null,
      a.placa,
      a.vehiculo,
      getTipoActividad(a.tipo).label,
      responsableDe(a) || null,
      detalleDe(a) || null,
      a.kilometraje > 0 ? a.kilometraje : null,
      TEXTO_ESTADO[estadoClave(a)] ?? ESTADO_ACTIVIDAD[a.estado].label,
      a.tipo === 'MANTENIMIENTO' && a.validacion && a.estado !== 'ANULADA'
        ? ESTADO_VALIDACION[a.validacion].label
        : null,
    ],
  }));
  agregarKmActual(km, columnas, filas, lista, (a) => String(a.activo_id), 7);
  const vivas = lista.filter((a) => a.estado !== 'ANULADA');
  return {
    titulo: 'Flota · Eventos',
    periodo: periodoTexto(desde, hasta),
    filtros: [
      textoFiltro('Camionetas', nombresPlacas(valores(f.activo), placas)),
      textoFiltro(
        'Evento',
        valores(f.tipo).map((v) => getTipoActividad(v as ActividadResumen['tipo'])?.label),
      ),
      textoFiltro(
        'Estado',
        valores(f.estado).map((v) => TEXTO_ESTADO[v]),
      ),
      f.q ? `Búsqueda: ${f.q}` : null,
    ].filter(Boolean) as string[],
    resumen: [
      { etiqueta: 'Eventos', valor: String(vivas.length) },
      { etiqueta: 'Camionetas', valor: String(new Set(vivas.map((a) => a.activo_id)).size) },
      { etiqueta: 'En curso', valor: String(vivas.filter((a) => a.estado === 'EN_CURSO').length) },
      { etiqueta: 'Por validar', valor: String(vivas.filter(porValidar).length) },
    ],
    columnas,
    filas,
    totales: null,
    archivo: `flota-eventos_${desde}_${hasta}`,
  };
};

export const armarTaller = (
  filasDetalle: FilaDetalleCamioneta[],
  f: FiltrosFlota,
  hoy: string,
  placas: Map<string, string>,
  km?: KmActual,
): ModeloReporte => {
  const lista = filasDetalle.filter(
    (x) =>
      cumpleTexto(f.activo, String(x.activo_id)) &&
      cumpleTexto(f.fase, x.estado_clave) &&
      hay(f.q, x.placa, x.comercial, x.taller, x.nota_comercial, x.observaciones, x.se_quedo_en, ...x.trabajos),
  );
  const columnas: ColumnaReporte[] = [
    { titulo: 'Placa', peso: 1.2, ancho: 12 },
    { titulo: 'Responsable', peso: 2.2, ancho: 26 },
    {
      titulo: 'Estado',
      peso: 2,
      ancho: 24,
      tonos: {
        Solicitada: 'neutro',
        'Pendiente de aprobación': 'aviso',
        'Aprobada, aún no ingresa': 'info',
        'En taller': 'ok',
      },
    },
    { titulo: 'Trabajos', peso: 4, ancho: 44, lineas: 4 },
    { titulo: 'Taller', peso: 1.8, ancho: 20, ocultarMovil: true },
    { titulo: 'Ingreso', tipo: 'fecha', peso: 1.3, ancho: 13, ocultarMovil: true },
    { titulo: 'Entrega estimada', tipo: 'fecha', peso: 1.4, ancho: 15, ocultarMovil: true },
    { titulo: 'Seguimiento', peso: 4, ancho: 46, lineas: 4, ocultarMovil: true },
  ];
  const filas: FilaReporte[] = lista.map((x) => ({
    id: claveFila(x),
    celdas: [
      x.placa,
      x.comercial,
      ESTADOS_FILA[x.estado_clave].texto,
      x.trabajos.join('\n') || null,
      x.taller,
      x.fecha_ingreso,
      x.fecha_entrega,
      [x.observaciones && `Observaciones: ${x.observaciones}`, x.se_quedo_en && `Se quedó en: ${x.se_quedo_en}`]
        .filter(Boolean)
        .join('\n') || null,
    ],
  }));
  agregarKmActual(km, columnas, filas, lista, (x) => String(x.activo_id), 0);
  const cuenta = (k: FilaDetalleCamioneta['estado_clave']) => lista.filter((x) => x.estado_clave === k).length;
  return {
    titulo: 'Flota · En trámite y taller',
    periodo: `Al ${fechaDMA(hoy)}`,
    filtros: [
      textoFiltro('Camionetas', nombresPlacas(valores(f.activo), placas)),
      textoFiltro(
        'Estado',
        valores(f.fase).map((v) => ESTADOS_FILA[v as keyof typeof ESTADOS_FILA]?.texto),
      ),
      f.q ? `Búsqueda: ${f.q}` : null,
    ].filter(Boolean) as string[],
    resumen: [
      { etiqueta: 'Camionetas', valor: String(new Set(lista.map((x) => x.activo_id)).size) },
      { etiqueta: 'En taller', valor: String(cuenta('EN_TALLER')) },
      { etiqueta: 'Aprobadas', valor: String(cuenta('RESERVADA')) },
      { etiqueta: 'Por aprobar', valor: String(cuenta('FIRMADA') + cuenta('PENDIENTE')) },
    ],
    columnas,
    filas,
    totales: null,
    archivo: `flota-en-taller_${hoy}`,
  };
};

export const armarCombustible = (
  cargas: CargaCombustible[],
  f: FiltrosFlota,
  desde: string,
  hasta: string,
  placas: Map<string, string>,
  km?: KmActual,
): ModeloReporte => {
  const lista = cargas.filter(
    (c) =>
      cumpleTexto(f.activo, String(c.activoId)) &&
      cumpleTexto(f.estado, c.estado) &&
      hay(f.q, c.placa, c.vehiculo, c.responsable),
  );
  const columnas: ColumnaReporte[] = [
    { titulo: 'Fecha', tipo: 'fecha', peso: 1.3, ancho: 13 },
    { titulo: 'Placa', peso: 1.2, ancho: 12 },
    { titulo: 'Vehículo', peso: 2.4, ancho: 28, ocultarMovil: true },
    { titulo: 'Responsable', peso: 2.4, ancho: 28 },
    { titulo: 'Km', tipo: 'entero', peso: 1.2, ancho: 12 },
    { titulo: 'Recorrido', tipo: 'entero', peso: 1.2, ancho: 12, ocultarMovil: true },
    { titulo: 'Estado', peso: 1.4, ancho: 14, tonos: { Válida: 'ok', 'Por revisar': 'aviso' } },
  ];
  const filas: FilaReporte[] = lista.map((c) => ({
    id: String(c.id),
    celdas: [
      c.fecha,
      c.placa,
      c.vehiculo,
      c.responsable,
      c.km,
      c.recorridos,
      c.estado === 'VALIDA' ? 'Válida' : 'Por revisar',
    ],
  }));
  agregarKmActual(km, columnas, filas, lista, (c) => String(c.activoId), 4);
  return {
    titulo: 'Flota · Combustible',
    periodo: periodoTexto(desde, hasta),
    filtros: [
      textoFiltro('Camionetas', nombresPlacas(valores(f.activo), placas)),
      textoFiltro(
        'Estado',
        valores(f.estado).map((v) => OPCIONES_ESTADO_CARGA.find((o) => o.valor === v)?.texto),
      ),
      f.q ? `Búsqueda: ${f.q}` : null,
    ].filter(Boolean) as string[],
    resumen: [
      { etiqueta: 'Cargas', valor: String(lista.length) },
      { etiqueta: 'Camionetas', valor: String(new Set(lista.map((c) => c.activoId)).size) },
      {
        etiqueta: 'Km recorridos',
        valor: lista.reduce((t, c) => t + (c.recorridos ?? 0), 0).toLocaleString('es-BO'),
      },
      { etiqueta: 'Por revisar', valor: String(lista.filter((c) => c.estado === 'REVISAR').length) },
    ],
    columnas,
    filas,
    totales: null,
    archivo: `flota-combustible_${desde}_${hasta}`,
  };
};

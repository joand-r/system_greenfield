import { cumpleTexto, textoFiltro, valores } from '../../reportes/filtros';
import {
  fechaDMA,
  sumaColumna,
  type CeldaReporte,
  type ColumnaReporte,
  type FilaReporte,
  type ModeloReporte,
} from '../../reportes/modelo';
import {
  CLASIFICACIONES,
  getNombreClasificacion,
  getNombreEstadoActivo,
  getNombreTipoActivo,
  type Activo,
} from '../../../services/activos/activo.service';
import type { Movimiento } from '../../../services/activos/movimiento.service';
import type { OpcionMultiple } from '../../ui/SelectorMultiple';

export interface DatosActivos {
  activos: Activo[];
  movimientos: Movimiento[];
}

export type ClaveReporte = 'resumen' | 'inventario' | 'movimientos' | 'bajas';
export type ClaveFiltro = 'clasificacion' | 'tipo' | 'estado' | 'lugar' | 'tipoMov';

export interface FiltrosReporte {
  q: string;
  clasificacion: string;
  tipo: string;
  estado: string;
  lugar: string;
  tipoMov: string;
}
export const FILTROS_VACIOS: FiltrosReporte = {
  q: '',
  clasificacion: '',
  tipo: '',
  estado: '',
  lugar: '',
  tipoMov: '',
};

export interface DefReporte {
  clave: ClaveReporte;
  titulo: string;
  usaPeriodo: boolean;
  filtros: ClaveFiltro[];
}

export const REPORTES: DefReporte[] = [
  { clave: 'resumen', titulo: 'Resumen', usaPeriodo: false, filtros: ['clasificacion', 'lugar', 'estado'] },
  {
    clave: 'inventario',
    titulo: 'Inventario',
    usaPeriodo: false,
    filtros: ['clasificacion', 'tipo', 'estado', 'lugar'],
  },
  { clave: 'movimientos', titulo: 'Movimientos', usaPeriodo: true, filtros: ['tipoMov', 'lugar'] },
  { clave: 'bajas', titulo: 'Bajas y traspasos', usaPeriodo: false, filtros: ['tipo', 'estado', 'lugar'] },
];

export const ESTADOS_FUERA = ['TRANSFERIR', 'VENDIDO', 'DONADO', 'DANADO', 'EXTRAVIADO'];
export const enServicio = (a: Activo) => !ESTADOS_FUERA.includes(a.estado ?? '');

const ESTADOS_EN_SERVICIO = ['NUEVO', 'USADO', 'DISPONIBLE', 'ASIGNADO', 'REPARADO', 'DESUSO'];

const hay = (q: string, ...campos: (string | null | undefined)[]) =>
  !q.trim() || campos.join(' ').toLowerCase().includes(q.trim().toLowerCase());
const unidades = (a: Activo) => a.cantidad ?? 1;
const costo = (a: Activo) => Number(a.costo_adquision ?? 0) || 0;
const nombreTipoMov = (t?: string | null) => (t ? t.replace(/_/g, ' ').toLowerCase() : 'movimiento');
const capitalizar = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const periodoTexto = (desde: string, hasta: string) =>
  desde === hasta ? fechaDMA(desde) : `${fechaDMA(desde)} – ${fechaDMA(hasta)}`;
const bs = (n: number) => n.toLocaleString('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const ordenar = (a: string, b: string) => a.localeCompare(b, 'es');

const unicos = (lista: (string | null | undefined)[]): OpcionMultiple[] =>
  [...new Set(lista.filter((x): x is string => !!x))].sort(ordenar).map((x) => ({ valor: x, texto: x }));

export const defFiltros = (
  clave: ClaveReporte,
  d: DatosActivos | null,
): Record<
  ClaveFiltro,
  { etiqueta: string; todos: string; opciones: OpcionMultiple[]; campo: keyof FiltrosReporte }
> => {
  const activos = d?.activos ?? [];
  const estados = clave === 'bajas' ? ESTADOS_FUERA : ESTADOS_EN_SERVICIO;
  return {
    clasificacion: {
      etiqueta: 'Clasificación',
      todos: 'Todas',
      opciones: CLASIFICACIONES.map((c) => ({ valor: c.valor, texto: c.nombre })),
      campo: 'clasificacion',
    },
    tipo: {
      etiqueta: 'Tipo',
      todos: 'Todos',
      opciones: [...new Set(activos.map((a) => a.tipo_activo))]
        .map((t) => ({ valor: t, texto: getNombreTipoActivo(t) }))
        .sort((a, b) => ordenar(a.texto, b.texto)),
      campo: 'tipo',
    },
    estado: {
      etiqueta: 'Estado',
      todos: 'Todos',
      opciones: estados.map((e) => ({ valor: e, texto: getNombreEstadoActivo(e) })),
      campo: 'estado',
    },
    lugar: {
      etiqueta: 'Lugar',
      todos: 'Todos',
      opciones:
        clave === 'movimientos'
          ? unicos((d?.movimientos ?? []).flatMap((m) => [m.lugar_origen_nombre, m.lugar_destino_nombre]))
          : unicos(activos.map((a) => a.lugar_nombre)),
      campo: 'lugar',
    },
    tipoMov: {
      etiqueta: 'Tipo de movimiento',
      todos: 'Todos',
      opciones: [...new Set((d?.movimientos ?? []).map((m) => m.tipo_movimiento).filter((t): t is string => !!t))]
        .sort(ordenar)
        .map((t) => ({ valor: t, texto: capitalizar(nombreTipoMov(t)) })),
      campo: 'tipoMov',
    },
  };
};

const filtroActivo = (a: Activo, f: FiltrosReporte) =>
  cumpleTexto(f.clasificacion, a.clasificacion ?? 'FIJO') &&
  cumpleTexto(f.tipo, a.tipo_activo) &&
  cumpleTexto(f.estado, a.estado) &&
  cumpleTexto(f.lugar, a.lugar_nombre) &&
  hay(f.q, a.codigo, a.nombre, a.serie, a.placa, a.marca_nombre, a.lugar_nombre, a.proveedor_nombre);

const textosFiltro = (f: FiltrosReporte, claves: ClaveFiltro[]): string[] => {
  const nombres: Record<ClaveFiltro, (v: string) => string> = {
    clasificacion: (v) => getNombreClasificacion(v),
    tipo: (v) => getNombreTipoActivo(v),
    estado: (v) => getNombreEstadoActivo(v),
    lugar: (v) => v,
    tipoMov: (v) => capitalizar(nombreTipoMov(v)),
  };
  const etiquetas: Record<ClaveFiltro, string> = {
    clasificacion: 'Clasificación',
    tipo: 'Tipo',
    estado: 'Estado',
    lugar: 'Lugar',
    tipoMov: 'Movimiento',
  };
  return [
    ...claves.map((k) => textoFiltro(etiquetas[k], valores(f[k]).map(nombres[k]))),
    f.q ? `Búsqueda: ${f.q}` : null,
  ].filter(Boolean) as string[];
};

const COLUMNAS_ACTIVO: ColumnaReporte[] = [
  { titulo: 'Código', peso: 1.4, ancho: 14 },
  { titulo: 'Nombre', peso: 3, ancho: 32 },
  { titulo: 'Tipo', peso: 2, ancho: 22, ocultarMovil: true },
  { titulo: 'Lugar', peso: 2, ancho: 22 },
  { titulo: 'Marca', peso: 1.4, ancho: 16, ocultarMovil: true },
  { titulo: 'Cant.', tipo: 'entero', peso: 0.8, ancho: 8, ocultarMovil: true },
  { titulo: 'Adquirido', tipo: 'fecha', peso: 1.3, ancho: 13, ocultarMovil: true },
  { titulo: 'Costo (Bs)', tipo: 'bs', peso: 1.4, ancho: 14 },
  {
    titulo: 'Estado',
    peso: 1.4,
    ancho: 14,
    tonos: {
      Nuevo: 'info',
      Usado: 'neutro',
      Disponible: 'ok',
      Asignado: 'ok',
      Reparado: 'info',
      'En desuso': 'aviso',
      'Por transferir': 'aviso',
      Vendido: 'neutro',
      Donado: 'neutro',
      Dañado: 'error',
    },
  },
];

const filaActivo = (a: Activo): FilaReporte => ({
  id: String(a.id),
  celdas: [
    a.codigo,
    a.nombre,
    getNombreTipoActivo(a.tipo_activo),
    a.lugar_nombre ?? null,
    a.marca_nombre ?? null,
    unidades(a),
    a.fecha_adquision ? a.fecha_adquision.slice(0, 10) : null,
    a.costo_adquision == null ? null : Number(a.costo_adquision),
    getNombreEstadoActivo(a.estado ?? ''),
  ],
});

const totalesActivo = (filas: FilaReporte[]): CeldaReporte[] => [
  'Total',
  null,
  null,
  null,
  null,
  sumaColumna(filas, 5),
  null,
  sumaColumna(filas, 7),
  null,
];

const armarInventario = (d: DatosActivos, f: FiltrosReporte): ModeloReporte => {
  const lista = d.activos
    .filter((a) => enServicio(a) && filtroActivo(a, f))
    .sort((a, b) => ordenar(a.codigo, b.codigo));
  const filas = lista.map(filaActivo);
  return {
    titulo: 'Activos · Inventario',
    periodo: 'Activos en servicio',
    filtros: textosFiltro(f, ['clasificacion', 'tipo', 'estado', 'lugar']),
    resumen: [
      { etiqueta: 'Registros', valor: String(lista.length) },
      { etiqueta: 'Unidades', valor: lista.reduce((t, a) => t + unidades(a), 0).toLocaleString('es-BO') },
      { etiqueta: 'Costo de compra', valor: `Bs ${bs(lista.reduce((t, a) => t + costo(a), 0))}` },
    ],
    columnas: COLUMNAS_ACTIVO,
    filas,
    totales: totalesActivo(filas),
    archivo: 'activos-inventario',
  };
};

const armarBajas = (d: DatosActivos, f: FiltrosReporte): ModeloReporte => {
  const lista = d.activos
    .filter((a) => !enServicio(a) && filtroActivo(a, f))
    .sort((a, b) => ordenar(a.codigo, b.codigo));
  const filas = lista.map(filaActivo);
  const cuenta = (e: string) => lista.filter((a) => a.estado === e).length;
  return {
    titulo: 'Activos · Bajas y traspasos',
    periodo: 'Vendidos, donados, dañados, extraviados y por transferir',
    filtros: textosFiltro(f, ['tipo', 'estado', 'lugar']),
    resumen: [
      { etiqueta: 'Registros', valor: String(lista.length) },
      { etiqueta: 'Por transferir', valor: String(cuenta('TRANSFERIR')) },
      { etiqueta: 'Dañados', valor: String(cuenta('DANADO')) },
      { etiqueta: 'Extraviados', valor: String(cuenta('EXTRAVIADO')) },
      { etiqueta: 'Vendidos o donados', valor: String(cuenta('VENDIDO') + cuenta('DONADO')) },
    ],
    columnas: COLUMNAS_ACTIVO,
    filas,
    totales: totalesActivo(filas),
    archivo: 'activos-bajas-y-traspasos',
  };
};

const armarResumen = (d: DatosActivos, f: FiltrosReporte): ModeloReporte => {
  const lista = d.activos.filter((a) => enServicio(a) && filtroActivo(a, f));
  const porTipo = new Map<string, { registros: number; unidades: number; costo: number }>();
  lista.forEach((a) => {
    const t = getNombreTipoActivo(a.tipo_activo);
    const x = porTipo.get(t) ?? { registros: 0, unidades: 0, costo: 0 };
    x.registros += 1;
    x.unidades += unidades(a);
    x.costo += costo(a);
    porTipo.set(t, x);
  });
  const filas: FilaReporte[] = [...porTipo.entries()]
    .sort((a, b) => b[1].costo - a[1].costo || ordenar(a[0], b[0]))
    .map(([tipo, x]) => ({ id: tipo, celdas: [tipo, x.registros, x.unidades, x.costo] }));
  const columnas: ColumnaReporte[] = [
    { titulo: 'Tipo de activo', peso: 4, ancho: 36 },
    { titulo: 'Registros', tipo: 'entero', peso: 1.4, ancho: 12 },
    { titulo: 'Unidades', tipo: 'entero', peso: 1.4, ancho: 12 },
    { titulo: 'Costo de compra (Bs)', tipo: 'bs', peso: 2, ancho: 20 },
  ];
  return {
    titulo: 'Activos · Resumen',
    periodo: 'Activos en servicio',
    filtros: textosFiltro(f, ['clasificacion', 'lugar', 'estado']),
    resumen: [
      { etiqueta: 'Registros', valor: String(lista.length) },
      { etiqueta: 'Unidades', valor: lista.reduce((t, a) => t + unidades(a), 0).toLocaleString('es-BO') },
      { etiqueta: 'Costo de compra', valor: `Bs ${bs(lista.reduce((t, a) => t + costo(a), 0))}` },
      { etiqueta: 'Fuera de servicio', valor: String(d.activos.filter((a) => !enServicio(a)).length) },
    ],
    columnas,
    filas,
    totales: ['Total', sumaColumna(filas, 1), sumaColumna(filas, 2), sumaColumna(filas, 3)],
    archivo: 'activos-resumen',
  };
};

const armarMovimientos = (d: DatosActivos, f: FiltrosReporte, desde: string, hasta: string): ModeloReporte => {
  const lista = d.movimientos
    .filter((m) => {
      const dia = (m.fecha_movimiento ?? m.created_at ?? '').slice(0, 10);
      return (
        dia >= desde &&
        dia <= hasta &&
        cumpleTexto(f.tipoMov, m.tipo_movimiento) &&
        (!valores(f.lugar).length ||
          cumpleTexto(f.lugar, m.lugar_origen_nombre) ||
          cumpleTexto(f.lugar, m.lugar_destino_nombre)) &&
        hay(
          f.q,
          m.codigo_movimiento,
          m.activo_codigo,
          m.activo_nombre,
          m.responsable,
          m.motivo,
          m.lugar_origen_nombre,
          m.lugar_destino_nombre,
        )
      );
    })
    .sort((a, b) => `${b.fecha_movimiento ?? ''}${b.id}`.localeCompare(`${a.fecha_movimiento ?? ''}${a.id}`));
  const columnas: ColumnaReporte[] = [
    { titulo: 'Fecha', tipo: 'fecha', peso: 1.3, ancho: 13 },
    { titulo: 'Activo', peso: 4, ancho: 36 },
    { titulo: 'Tipo', peso: 1.6, ancho: 16 },
    { titulo: 'Origen', peso: 2, ancho: 22, ocultarMovil: true },
    { titulo: 'Destino', peso: 2, ancho: 22, ocultarMovil: true },
    { titulo: 'Responsable', peso: 2, ancho: 24 },
    { titulo: 'Motivo', peso: 2.5, ancho: 32, lineas: 2, ocultarMovil: true },
  ];
  const filas: FilaReporte[] = lista.map((m) => ({
    id: String(m.id),
    celdas: [
      (m.fecha_movimiento ?? m.created_at).slice(0, 10),
      [m.activo_codigo, m.activo_nombre].filter(Boolean).join(' · ') || null,
      capitalizar(nombreTipoMov(m.tipo_movimiento)),
      m.lugar_origen_nombre ?? null,
      m.lugar_destino_nombre ?? null,
      m.responsable ?? null,
      m.motivo ?? null,
    ],
  }));
  return {
    titulo: 'Activos · Movimientos',
    periodo: periodoTexto(desde, hasta),
    filtros: textosFiltro(f, ['tipoMov', 'lugar']),
    resumen: [
      { etiqueta: 'Movimientos', valor: String(lista.length) },
      { etiqueta: 'Activos movidos', valor: String(new Set(lista.map((m) => m.activo_id)).size) },
      { etiqueta: 'Responsables', valor: String(new Set(lista.map((m) => m.responsable).filter(Boolean)).size) },
    ],
    columnas,
    filas,
    totales: null,
    archivo: `activos-movimientos_${desde}_${hasta}`,
  };
};

export const armarReporte = (
  clave: ClaveReporte,
  d: DatosActivos,
  f: FiltrosReporte,
  desde: string,
  hasta: string,
): ModeloReporte => {
  if (clave === 'inventario') return armarInventario(d, f);
  if (clave === 'bajas') return armarBajas(d, f);
  if (clave === 'movimientos') return armarMovimientos(d, f, desde, hasta);
  return armarResumen(d, f);
};

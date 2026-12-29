import { cumpleTexto, textoFiltro, valores } from '../../reportes/filtros';
import {
  sumaColumna,
  type CeldaReporte,
  type ColumnaReporte,
  type FilaReporte,
  type ModeloReporte,
} from '../../reportes/modelo';
import {
  getNombreEstadoCelular,
  getNombreEstadoLinea,
  type CelularLinea,
  type Linea,
} from '../../../services/telefonia/linea.service';
import type { OpcionMultiple } from '../../ui/SelectorMultiple';

export interface DatosLineas {
  lineas: Linea[];
  celulares: CelularLinea[];
}

export type ClaveReporte = 'resumen' | 'lineas' | 'responsables' | 'celulares';
export type ClaveFiltro = 'telefonia' | 'plan' | 'estado' | 'estadoCelular' | 'marca';

export interface FiltrosReporte {
  q: string;
  telefonia: string;
  plan: string;
  estado: string;
  estadoCelular: string;
  marca: string;
}
export const FILTROS_VACIOS: FiltrosReporte = {
  q: '',
  telefonia: '',
  plan: '',
  estado: '',
  estadoCelular: '',
  marca: '',
};

export interface DefReporte {
  clave: ClaveReporte;
  titulo: string;
  filtros: ClaveFiltro[];
}

export const REPORTES: DefReporte[] = [
  { clave: 'resumen', titulo: 'Resumen', filtros: ['telefonia', 'estado'] },
  { clave: 'lineas', titulo: 'Líneas', filtros: ['telefonia', 'plan', 'estado'] },
  { clave: 'responsables', titulo: 'Por responsable', filtros: ['telefonia'] },
  { clave: 'celulares', titulo: 'Celulares', filtros: ['estadoCelular', 'marca'] },
];

const ESTADOS_LINEA = ['ACTIVA', 'DISPONIBLE', 'BAJA'];
const ESTADOS_CELULAR = ['ACTIVO', 'DISPONIBLE', 'DESHABILITADO', 'BAJA'];

const hay = (q: string, ...campos: (string | null | undefined)[]) =>
  !q.trim() || campos.join(' ').toLowerCase().includes(q.trim().toLowerCase());
const ordenar = (a: string, b: string) => a.localeCompare(b, 'es');
const bs = (n: number) => n.toLocaleString('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const costoMes = (l: Linea) => (l.estado === 'ACTIVA' ? Number(l.plan_costo ?? 0) : 0);

const unicos = (lista: (string | null | undefined)[]): OpcionMultiple[] =>
  [...new Set(lista.filter((x): x is string => !!x))].sort(ordenar).map((x) => ({ valor: x, texto: x }));

export const defFiltros = (
  d: DatosLineas | null,
): Record<
  ClaveFiltro,
  { etiqueta: string; todos: string; opciones: OpcionMultiple[]; campo: keyof FiltrosReporte }
> => ({
  telefonia: {
    etiqueta: 'Telefonía',
    todos: 'Todas',
    opciones: unicos((d?.lineas ?? []).map((l) => l.telefonia_nombre)),
    campo: 'telefonia',
  },
  plan: {
    etiqueta: 'Plan',
    todos: 'Todos',
    opciones: unicos((d?.lineas ?? []).map((l) => l.plan_nombre)),
    campo: 'plan',
  },
  estado: {
    etiqueta: 'Estado',
    todos: 'Todos',
    opciones: ESTADOS_LINEA.map((e) => ({ valor: e, texto: getNombreEstadoLinea(e) })),
    campo: 'estado',
  },
  estadoCelular: {
    etiqueta: 'Estado',
    todos: 'Todos',
    opciones: ESTADOS_CELULAR.map((e) => ({ valor: e, texto: getNombreEstadoCelular(e) })),
    campo: 'estadoCelular',
  },
  marca: {
    etiqueta: 'Marca',
    todos: 'Todas',
    opciones: unicos((d?.celulares ?? []).map((c) => c.marca_nombre)),
    campo: 'marca',
  },
});

const textosFiltro = (f: FiltrosReporte, claves: ClaveFiltro[]): string[] => {
  const etiquetas: Record<ClaveFiltro, string> = {
    telefonia: 'Telefonía',
    plan: 'Plan',
    estado: 'Estado',
    estadoCelular: 'Estado',
    marca: 'Marca',
  };
  const nombre = (k: ClaveFiltro, v: string) =>
    k === 'estado' ? getNombreEstadoLinea(v) : k === 'estadoCelular' ? getNombreEstadoCelular(v) : v;
  return [
    ...claves.map((k) =>
      textoFiltro(
        etiquetas[k],
        valores(f[k]).map((v) => nombre(k, v)),
      ),
    ),
    f.q ? `Búsqueda: ${f.q}` : null,
  ].filter(Boolean) as string[];
};

const filtrarLineas = (d: DatosLineas, f: FiltrosReporte) =>
  d.lineas.filter(
    (l) =>
      cumpleTexto(f.telefonia, l.telefonia_nombre) &&
      cumpleTexto(f.plan, l.plan_nombre) &&
      cumpleTexto(f.estado, l.estado) &&
      hay(
        f.q,
        l.numero,
        l.personal_nombre,
        l.personal_departamento,
        l.plan_nombre,
        l.telefonia_nombre,
        l.celular_codigo,
        l.celular_modelo,
      ),
  );

const conteo = (lista: Linea[], estado: string) => lista.filter((l) => l.estado === estado).length;

const armarLineas = (d: DatosLineas, f: FiltrosReporte): ModeloReporte => {
  const lista = filtrarLineas(d, f).sort((a, b) => ordenar(a.numero, b.numero));
  const columnas: ColumnaReporte[] = [
    { titulo: 'Número', peso: 1.5, ancho: 14 },
    { titulo: 'Responsable', peso: 2.6, ancho: 28 },
    { titulo: 'Departamento', peso: 2, ancho: 22, ocultarMovil: true },
    { titulo: 'Telefonía', peso: 1.6, ancho: 16, ocultarMovil: true },
    { titulo: 'Plan', peso: 2, ancho: 22 },
    { titulo: 'Equipo', peso: 2, ancho: 22, ocultarMovil: true },
    { titulo: 'Desde', tipo: 'fecha', peso: 1.3, ancho: 13, ocultarMovil: true },
    { titulo: 'Costo mensual (Bs)', tipo: 'bs', peso: 1.5, ancho: 16 },
    {
      titulo: 'Estado',
      peso: 1.3,
      ancho: 13,
      tonos: { Activa: 'ok', Disponible: 'info', 'De Baja': 'neutro' },
    },
  ];
  const filas: FilaReporte[] = lista.map((l) => ({
    id: String(l.id),
    anulada: l.estado === 'BAJA' || undefined,
    celdas: [
      l.numero,
      l.personal_nombre ?? null,
      l.personal_departamento ?? null,
      l.telefonia_nombre ?? null,
      l.plan_nombre ?? null,
      [l.celular_codigo, l.celular_modelo].filter(Boolean).join(' · ') || null,
      l.fecha_asignacion ? l.fecha_asignacion.slice(0, 10) : null,
      l.plan_costo ?? null,
      getNombreEstadoLinea(l.estado),
    ],
  }));
  const totales: CeldaReporte[] = ['Total', null, null, null, null, null, null, sumaColumna(filas, 7), null];
  return {
    titulo: 'Líneas · Detalle',
    periodo: 'Estado actual',
    filtros: textosFiltro(f, ['telefonia', 'plan', 'estado']),
    resumen: [
      { etiqueta: 'Líneas', valor: String(lista.length) },
      { etiqueta: 'Activas', valor: String(conteo(lista, 'ACTIVA')) },
      { etiqueta: 'Disponibles', valor: String(conteo(lista, 'DISPONIBLE')) },
      { etiqueta: 'Costo mensual (activas)', valor: `Bs ${bs(lista.reduce((t, l) => t + costoMes(l), 0))}` },
    ],
    columnas,
    filas,
    totales,
    archivo: 'lineas-detalle',
  };
};

const armarResumen = (d: DatosLineas, f: FiltrosReporte): ModeloReporte => {
  const lista = filtrarLineas(d, f);
  const grupos = new Map<string, { telefonia: string; plan: string; total: number; activas: number; costo: number }>();
  lista.forEach((l) => {
    const clave = `${l.telefonia_nombre ?? ''}|${l.plan_nombre ?? ''}`;
    const x = grupos.get(clave) ?? {
      telefonia: l.telefonia_nombre ?? 'Sin telefonía',
      plan: l.plan_nombre ?? 'Sin plan',
      total: 0,
      activas: 0,
      costo: 0,
    };
    x.total += 1;
    if (l.estado === 'ACTIVA') x.activas += 1;
    x.costo += costoMes(l);
    grupos.set(clave, x);
  });
  const filas: FilaReporte[] = [...grupos.entries()]
    .sort((a, b) => b[1].costo - a[1].costo || ordenar(a[1].plan, b[1].plan))
    .map(([id, x]) => ({ id, celdas: [x.telefonia, x.plan, x.total, x.activas, x.costo] }));
  const columnas: ColumnaReporte[] = [
    { titulo: 'Telefonía', peso: 2, ancho: 22 },
    { titulo: 'Plan', peso: 3, ancho: 30 },
    { titulo: 'Líneas', tipo: 'entero', peso: 1.2, ancho: 10 },
    { titulo: 'Activas', tipo: 'entero', peso: 1.2, ancho: 10 },
    { titulo: 'Costo mensual (Bs)', tipo: 'bs', peso: 1.8, ancho: 18 },
  ];
  return {
    titulo: 'Líneas · Resumen',
    periodo: 'Estado actual',
    filtros: textosFiltro(f, ['telefonia', 'estado']),
    resumen: [
      { etiqueta: 'Líneas', valor: String(lista.length) },
      { etiqueta: 'Activas', valor: String(conteo(lista, 'ACTIVA')) },
      { etiqueta: 'Disponibles', valor: String(conteo(lista, 'DISPONIBLE')) },
      { etiqueta: 'Costo mensual', valor: `Bs ${bs(lista.reduce((t, l) => t + costoMes(l), 0))}` },
    ],
    columnas,
    filas,
    totales: ['Total', null, sumaColumna(filas, 2), sumaColumna(filas, 3), sumaColumna(filas, 4)],
    archivo: 'lineas-resumen',
  };
};

const armarResponsables = (d: DatosLineas, f: FiltrosReporte): ModeloReporte => {
  const lista = filtrarLineas(d, { ...f, estado: 'ACTIVA' }).filter((l) => l.personal_nombre);
  const grupos = new Map<string, { nombre: string; departamento: string | null; numeros: string[]; costo: number }>();
  lista.forEach((l) => {
    const clave = String(l.personal_id ?? l.personal_nombre);
    const x = grupos.get(clave) ?? {
      nombre: l.personal_nombre!,
      departamento: l.personal_departamento ?? null,
      numeros: [],
      costo: 0,
    };
    x.numeros.push(l.numero);
    x.costo += costoMes(l);
    grupos.set(clave, x);
  });
  const filas: FilaReporte[] = [...grupos.entries()]
    .sort((a, b) => b[1].costo - a[1].costo || ordenar(a[1].nombre, b[1].nombre))
    .map(([id, x]) => ({
      id,
      celdas: [x.nombre, x.departamento, x.numeros.length, x.numeros.join(', '), x.costo],
    }));
  const columnas: ColumnaReporte[] = [
    { titulo: 'Responsable', peso: 3, ancho: 30 },
    { titulo: 'Departamento', peso: 2, ancho: 22, ocultarMovil: true },
    { titulo: 'Líneas', tipo: 'entero', peso: 1, ancho: 9 },
    { titulo: 'Números', peso: 3, ancho: 30, lineas: 2, ocultarMovil: true },
    { titulo: 'Costo mensual (Bs)', tipo: 'bs', peso: 1.8, ancho: 18 },
  ];
  return {
    titulo: 'Líneas · Por responsable',
    periodo: 'Líneas activas',
    filtros: textosFiltro(f, ['telefonia']),
    resumen: [
      { etiqueta: 'Responsables', valor: String(filas.length) },
      { etiqueta: 'Líneas activas', valor: String(lista.length) },
      { etiqueta: 'Costo mensual', valor: `Bs ${bs(lista.reduce((t, l) => t + costoMes(l), 0))}` },
    ],
    columnas,
    filas,
    totales: ['Total', null, sumaColumna(filas, 2), null, sumaColumna(filas, 4)],
    archivo: 'lineas-por-responsable',
  };
};

const armarCelulares = (d: DatosLineas, f: FiltrosReporte): ModeloReporte => {
  const lista = d.celulares
    .filter(
      (c) =>
        cumpleTexto(f.estadoCelular, c.estado_operativo) &&
        cumpleTexto(f.marca, c.marca_nombre) &&
        hay(f.q, c.codigo, c.nombre, c.modelo, c.imei_1, c.imei_2, c.personal_nombre, c.linea_numero, c.lugar_nombre),
    )
    .sort((a, b) => ordenar(a.codigo, b.codigo));
  const columnas: ColumnaReporte[] = [
    { titulo: 'Código', peso: 1.4, ancho: 14 },
    { titulo: 'Equipo', peso: 2.6, ancho: 28 },
    { titulo: 'Marca', peso: 1.4, ancho: 14, ocultarMovil: true },
    { titulo: 'IMEI', peso: 2, ancho: 18, ocultarMovil: true },
    { titulo: 'Responsable', peso: 2.4, ancho: 26 },
    { titulo: 'Líneas', peso: 2, ancho: 22, ocultarMovil: true },
    { titulo: 'Lugar', peso: 1.8, ancho: 18, ocultarMovil: true },
    {
      titulo: 'Estado',
      peso: 1.5,
      ancho: 18,
      tonos: {
        'En Servicio (Activo)': 'info',
        Disponible: 'ok',
        Deshabilitado: 'aviso',
        'Dado de Baja': 'neutro',
      },
    },
  ];
  const filas: FilaReporte[] = lista.map((c) => ({
    id: String(c.id),
    anulada: c.estado_operativo === 'BAJA' || undefined,
    celdas: [
      c.codigo,
      c.modelo || c.nombre,
      c.marca_nombre ?? null,
      c.imei_1 ?? null,
      c.personal_nombre ?? c.lineas_asignadas?.find((l) => l.personal_nombre)?.personal_nombre ?? null,
      c.lineas_asignadas?.length ? c.lineas_asignadas.map((l) => l.numero).join(', ') : (c.linea_numero ?? null),
      c.lugar_nombre ?? null,
      getNombreEstadoCelular(c.estado_operativo),
    ],
  }));
  const cuenta = (e: string) => lista.filter((c) => c.estado_operativo === e).length;
  return {
    titulo: 'Líneas · Celulares',
    periodo: 'Estado actual',
    filtros: textosFiltro(f, ['estadoCelular', 'marca']),
    resumen: [
      { etiqueta: 'Celulares', valor: String(lista.length) },
      { etiqueta: 'En servicio', valor: String(cuenta('ACTIVO')) },
      { etiqueta: 'Disponibles', valor: String(cuenta('DISPONIBLE')) },
      { etiqueta: 'De baja', valor: String(cuenta('BAJA')) },
    ],
    columnas,
    filas,
    totales: null,
    archivo: 'lineas-celulares',
  };
};

export const armarReporte = (clave: ClaveReporte, d: DatosLineas, f: FiltrosReporte): ModeloReporte => {
  if (clave === 'lineas') return armarLineas(d, f);
  if (clave === 'responsables') return armarResponsables(d, f);
  if (clave === 'celulares') return armarCelulares(d, f);
  return armarResumen(d, f);
};

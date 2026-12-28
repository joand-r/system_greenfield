import {
  fechaDMA,
  sumaColumna,
  type CeldaReporte,
  type ColumnaReporte,
  type FilaReporte,
  type ModeloReporte,
} from '../../reportes/modelo';
import type { DatosReporte } from '../../../services/recepcion/reporte.service';
import { diasHasta, diasHastaCumple, edad, estadoLicencia, DIAS_AVISO } from '../fechas';
import { contraparte } from '../../../services/recepcion/documento.service';
import { cumpleTexto, textoFiltro, valores } from '../../reportes/filtros';
import type { OpcionMultiple } from '../../ui/SelectorMultiple';

export type ClaveReporte =
  'resumen' | 'documentos' | 'movimientos' | 'entradas' | 'salidas' | 'stock' | 'personal' | 'contactos';
export type ClaveFiltro = 'direccion' | 'estado' | 'item' | 'categoria' | 'contacto' | 'personal';

export interface FiltrosReporte {
  q: string;
  direccion: string;
  estado: string;
  item: string;
  categoria: string;
  contacto: string;
  personal: string;
  vista: string;
}
export const FILTROS_VACIOS: FiltrosReporte = {
  q: '',
  direccion: '',
  estado: '',
  item: '',
  categoria: '',
  contacto: '',
  personal: '',
  vista: '',
};

export interface DefReporte {
  clave: ClaveReporte;
  titulo: string;
  usaPeriodo: boolean;
  filtros: ClaveFiltro[];
  vistas?: { valor: string; texto: string }[];
}

export const REPORTES: DefReporte[] = [
  { clave: 'resumen', titulo: 'Resumen', usaPeriodo: true, filtros: [] },
  { clave: 'documentos', titulo: 'Documentos', usaPeriodo: true, filtros: ['direccion', 'contacto', 'personal'] },
  {
    clave: 'movimientos',
    titulo: 'Movimientos',
    usaPeriodo: true,
    filtros: ['item', 'categoria', 'personal', 'estado'],
  },
  { clave: 'entradas', titulo: 'Entradas', usaPeriodo: true, filtros: ['item', 'categoria', 'contacto', 'estado'] },
  { clave: 'salidas', titulo: 'Salidas', usaPeriodo: true, filtros: ['item', 'categoria', 'personal', 'estado'] },
  { clave: 'stock', titulo: 'Ítems', usaPeriodo: true, filtros: ['item', 'categoria', 'estado'] },
  {
    clave: 'personal',
    titulo: 'Personal',
    usaPeriodo: false,
    filtros: [],
    vistas: [
      { valor: 'ficha', texto: 'Ficha' },
      { valor: 'cumples', texto: 'Cumpleaños' },
      { valor: 'licencias', texto: 'Licencias' },
    ],
  },
  { clave: 'contactos', titulo: 'Contactos', usaPeriodo: false, filtros: ['categoria'] },
];

const NOMBRE_CATEGORIA: Record<string, string> = {
  proveedor: 'Proveedor',
  cliente: 'Cliente',
  institucion: 'Institución',
  otro: 'Otro',
};
const hay = (q: string, ...campos: (string | null | undefined)[]) =>
  !q.trim() || campos.join(' ').toLowerCase().includes(q.trim().toLowerCase());
const fila = (id: string | number, celdas: CeldaReporte[], anulada = false): FilaReporte => ({
  id: String(id),
  celdas,
  anulada: anulada || undefined,
});

const base = (d: DatosReporte, titulo: string, clave: string, usaPeriodo: boolean) => ({
  titulo: `Recepción · ${titulo}`,
  periodo: usaPeriodo ? `${fechaDMA(d.desde)} – ${fechaDMA(d.hasta)}` : `Al ${fechaDMA(d.hoy)}`,
  archivo: `recepcion-${clave}-${usaPeriodo ? `${d.desde}_${d.hasta}` : d.hoy}`,
});
const filtroTexto = (...x: (string | false | '' | null | undefined)[]): string[] => x.filter((t): t is string => !!t);

const documentos = (d: DatosReporte, f: FiltrosReporte): ModeloReporte => {
  const pers = valores(f.personal);
  const lista = d.documentos.filter(
    (x) =>
      cumpleTexto(f.direccion, x.direccion) &&
      cumpleTexto(f.contacto, contraparte(x)) &&
      (!pers.length || pers.includes(x.recibidoPor ?? '') || pers.includes(x.dirigidoA ?? '')) &&
      hay(f.q, contraparte(x), x.ubicacion, x.recibidoPor, x.dirigidoA),
  );
  const columnas: ColumnaReporte[] = [
    { titulo: 'Fecha', tipo: 'fecha', peso: 1.3, ancho: 12 },
    { titulo: 'Hora', peso: 0.9, ancho: 8, ocultarMovil: true },
    { titulo: 'Movimiento', peso: 1.4, ancho: 12, tonos: { Recibido: 'info', Enviado: 'ok' } },
    { titulo: 'De / Para', peso: 2.6, ancho: 28 },
    { titulo: 'Ubicación de envío', peso: 2.6, ancho: 30, ocultarMovil: true },
    { titulo: 'Recibido por', peso: 2, ancho: 24, ocultarMovil: true },
    { titulo: 'Dirigido a', peso: 2, ancho: 24, ocultarMovil: true },
    { titulo: 'Archivos', tipo: 'entero', peso: 1, ancho: 10, ocultarMovil: true },
  ];
  const filas = lista.map((x) =>
    fila(x.id, [
      x.fecha,
      x.hora,
      x.direccion === 'recibido' ? 'Recibido' : 'Enviado',
      contraparte(x),
      x.ubicacion,
      x.recibidoPor,
      x.dirigidoA,
      x.archivos,
    ]),
  );
  return {
    ...base(d, 'Documentos', 'documentos', true),
    filtros: filtroTexto(
      textoFiltro(
        'Movimiento',
        valores(f.direccion).map((v) => (v === 'recibido' ? 'Recibidos' : 'Enviados')),
      ),
      textoFiltro('De / Para', valores(f.contacto)),
      textoFiltro('Personal', pers),
      f.q && `Búsqueda: ${f.q}`,
    ),
    resumen: [
      { etiqueta: 'Documentos', valor: String(lista.length) },
      { etiqueta: 'Recibidos', valor: String(lista.filter((x) => x.direccion === 'recibido').length) },
      { etiqueta: 'Enviados', valor: String(lista.filter((x) => x.direccion === 'enviado').length) },
    ],
    columnas,
    filas,
    totales: filas.length
      ? columnas.map((c, i) => (i === 0 ? 'Total' : c.titulo === 'Archivos' ? sumaColumna(filas, i) : null))
      : null,
  };
};

type Linea = {
  id: number;
  numero: string;
  fecha: string;
  anulada: boolean;
  itemId: number;
  item: string;
  categoria: string | null;
  unidad: string;
  cantidad: number;
};
const estadoMovOk = (estado: string, anulada: boolean) => cumpleTexto(estado, anulada ? 'anulado' : 'vigente');
const filtrarLineas = <T extends Linea>(
  l: T[],
  f: FiltrosReporte,
  quien: (x: T) => string | null,
  filtroQuien: string,
  ...extra: (keyof T)[]
): T[] =>
  l.filter(
    (x) =>
      cumpleTexto(f.item, String(x.itemId)) &&
      cumpleTexto(f.categoria, x.categoria) &&
      cumpleTexto(filtroQuien, quien(x)) &&
      estadoMovOk(f.estado, x.anulada) &&
      hay(f.q, x.numero, x.item, x.categoria, ...extra.map((k) => String(x[k] ?? ''))),
  );

const textoFiltrosMov = (d: DatosReporte, f: FiltrosReporte, etiquetaQuien: string, filtroQuien: string) =>
  filtroTexto(
    textoFiltro(
      'Ítems',
      valores(f.item).map((v) => d.items.find((i) => String(i.id) === v)?.nombre),
    ),
    textoFiltro('Categoría', valores(f.categoria)),
    textoFiltro(etiquetaQuien, valores(filtroQuien)),
    textoFiltro(
      'Estado',
      valores(f.estado).map((v) => (v === 'anulado' ? 'Anulados' : 'Vigentes')),
    ),
    f.q && `Búsqueda: ${f.q}`,
  );

const resumenLineas = (l: { id: number; anulada: boolean; itemId: number }[]) => {
  const v = l.filter((x) => !x.anulada);
  return [
    { etiqueta: 'Registros', valor: String(new Set(v.map((x) => x.id)).size) },
    { etiqueta: 'Líneas', valor: String(v.length) },
    { etiqueta: 'Ítems distintos', valor: String(new Set(v.map((x) => x.itemId)).size) },
    { etiqueta: 'Anulados', valor: String(new Set(l.filter((x) => x.anulada).map((x) => x.id)).size) },
  ];
};

const entradas = (d: DatosReporte, f: FiltrosReporte): ModeloReporte => {
  const lista = filtrarLineas(
    d.entradas.map((x) => ({ ...x })),
    f,
    (x) => x.contacto,
    f.contacto,
    'contacto',
    'referencia',
  );
  const columnas: ColumnaReporte[] = [
    { titulo: 'Fecha', tipo: 'fecha', peso: 1.3, ancho: 12 },
    { titulo: 'Entrada', peso: 1.2, ancho: 12 },
    { titulo: 'Proveedor', peso: 2.2, ancho: 26 },
    { titulo: 'Referencia', peso: 1.6, ancho: 18, ocultarMovil: true },
    { titulo: 'Ítem', peso: 3, ancho: 32 },
    { titulo: 'Categoría', peso: 1.6, ancho: 16, ocultarMovil: true },
    { titulo: 'Cantidad', tipo: 'decimal', peso: 1.1, ancho: 11 },
    { titulo: 'Unidad', peso: 1, ancho: 10 },
  ];
  return {
    ...base(d, 'Entradas', 'entradas', true),
    filtros: textoFiltrosMov(d, f, 'Proveedor', f.contacto),
    resumen: resumenLineas(lista),
    columnas,
    filas: lista.map((x, i) =>
      fila(
        `${x.id}-${i}`,
        [x.fecha, x.numero, x.contacto, x.referencia, x.item, x.categoria, x.cantidad, x.unidad],
        x.anulada,
      ),
    ),
    totales: null,
  };
};

const salidas = (d: DatosReporte, f: FiltrosReporte): ModeloReporte => {
  const lista = filtrarLineas(
    d.salidas.map((x) => ({ ...x })),
    f,
    (x) => x.entregadoA,
    f.personal,
    'entregadoA',
    'motivo',
  );
  const columnas: ColumnaReporte[] = [
    { titulo: 'Fecha', tipo: 'fecha', peso: 1.3, ancho: 12 },
    { titulo: 'Salida', peso: 1.2, ancho: 12 },
    { titulo: 'Recibe', peso: 2.2, ancho: 26 },
    { titulo: 'Motivo', peso: 1.8, ancho: 22, ocultarMovil: true },
    { titulo: 'Ítem', peso: 3, ancho: 32 },
    { titulo: 'Categoría', peso: 1.6, ancho: 16, ocultarMovil: true },
    { titulo: 'Cantidad', tipo: 'decimal', peso: 1.1, ancho: 11 },
    { titulo: 'Unidad', peso: 1, ancho: 10 },
  ];
  return {
    ...base(d, 'Salidas', 'salidas', true),
    filtros: textoFiltrosMov(d, f, 'Recibe', f.personal),
    resumen: resumenLineas(lista),
    columnas,
    filas: lista.map((x, i) =>
      fila(
        `${x.id}-${i}`,
        [x.fecha, x.numero, x.entregadoA, x.motivo, x.item, x.categoria, x.cantidad, x.unidad],
        x.anulada,
      ),
    ),
    totales: null,
  };
};

const movimientos = (d: DatosReporte, f: FiltrosReporte): ModeloReporte => {
  const e = filtrarLineas(
    d.entradas.map((x) => ({ ...x })),
    f,
    (x) => x.contacto,
    f.personal,
    'contacto',
    'referencia',
  ).map((x) => ({ ...x, tipo: 'Entrada', quien: x.contacto, detalle: x.referencia }));
  const s = filtrarLineas(
    d.salidas.map((x) => ({ ...x })),
    f,
    (x) => x.entregadoA,
    f.personal,
    'entregadoA',
    'motivo',
  ).map((x) => ({ ...x, tipo: 'Salida', quien: x.entregadoA, detalle: x.motivo }));
  const lista = [...e, ...s].sort((a, b) =>
    a.fecha === b.fecha ? b.numero.localeCompare(a.numero) : b.fecha.localeCompare(a.fecha),
  );
  const columnas: ColumnaReporte[] = [
    { titulo: 'Fecha', tipo: 'fecha', peso: 1.3, ancho: 12 },
    { titulo: 'Tipo', peso: 1.1, ancho: 10, tonos: { Entrada: 'ok', Salida: 'info' } },
    { titulo: 'Número', peso: 1.2, ancho: 12 },
    { titulo: 'Ítem', peso: 3, ancho: 32 },
    { titulo: 'Cantidad', tipo: 'decimal', peso: 1.1, ancho: 11 },
    { titulo: 'Unidad', peso: 1, ancho: 10 },
    { titulo: 'Proveedor / Recibe', peso: 2.2, ancho: 26, ocultarMovil: true },
    { titulo: 'Referencia / Motivo', peso: 1.8, ancho: 22, ocultarMovil: true },
  ];
  const vE = e.filter((x) => !x.anulada);
  const vS = s.filter((x) => !x.anulada);
  return {
    ...base(d, 'Movimientos de inventario', 'movimientos', true),
    filtros: textoFiltrosMov(d, f, 'Proveedor / Recibe', f.personal),
    resumen: [
      { etiqueta: 'Entradas', valor: String(new Set(vE.map((x) => x.id)).size) },
      { etiqueta: 'Salidas', valor: String(new Set(vS.map((x) => x.id)).size) },
      { etiqueta: 'Ítems distintos', valor: String(new Set([...vE, ...vS].map((x) => x.itemId)).size) },
      {
        etiqueta: 'Anulados',
        valor: String(new Set([...e, ...s].filter((x) => x.anulada).map((x) => `${x.tipo}${x.id}`)).size),
      },
    ],
    columnas,
    filas: lista.map((x, i) =>
      fila(
        `${x.tipo}-${x.id}-${i}`,
        [x.fecha, x.tipo, x.numero, x.item, x.cantidad, x.unidad, x.quien, x.detalle],
        x.anulada,
      ),
    ),
    totales: null,
  };
};

const stock = (d: DatosReporte, f: FiltrosReporte): ModeloReporte => {
  const entro = new Map<number, number>();
  const salio = new Map<number, number>();
  d.entradas.filter((x) => !x.anulada).forEach((x) => entro.set(x.itemId, (entro.get(x.itemId) ?? 0) + x.cantidad));
  d.salidas.filter((x) => !x.anulada).forEach((x) => salio.set(x.itemId, (salio.get(x.itemId) ?? 0) + x.cantidad));
  const estadoDe = (i: DatosReporte['items'][number]) =>
    !i.activo ? 'Inactivo' : i.stock <= 0 ? 'Sin stock' : i.stock <= i.stockMinimo ? 'Bajo el mínimo' : 'Disponible';
  const activos = d.items.filter((i) => i.activo);
  const lista = d.items.filter((i) => {
    const e = estadoDe(i);
    const est = valores(f.estado);
    const ESTADO: Record<string, string> = {
      disponible: 'Disponible',
      bajo: 'Bajo el mínimo',
      sin: 'Sin stock',
      inactivo: 'Inactivo',
    };
    const okEstado = !est.length || est.some((k) => ESTADO[k] === e);
    return (
      okEstado &&
      cumpleTexto(f.item, String(i.id)) &&
      cumpleTexto(f.categoria, i.categoria) &&
      hay(f.q, i.nombre, i.codigo, i.categoria) &&
      (est.includes('inactivo') || i.activo)
    );
  });
  const columnas: ColumnaReporte[] = [
    { titulo: 'Código', peso: 1.2, ancho: 11 },
    { titulo: 'Ítem', peso: 3, ancho: 32 },
    { titulo: 'Categoría', peso: 1.6, ancho: 16, ocultarMovil: true },
    { titulo: 'Unidad', peso: 1, ancho: 10 },
    { titulo: 'Existencia', tipo: 'decimal', peso: 1.2, ancho: 12 },
    { titulo: 'Mínimo', tipo: 'decimal', peso: 1, ancho: 10, ocultarMovil: true },
    { titulo: 'Entró en el período', tipo: 'decimal', peso: 1.3, ancho: 14, ocultarMovil: true },
    { titulo: 'Salió en el período', tipo: 'decimal', peso: 1.3, ancho: 14, ocultarMovil: true },
    {
      titulo: 'Estado',
      peso: 1.6,
      ancho: 16,
      tonos: { Disponible: 'ok', 'Bajo el mínimo': 'aviso', 'Sin stock': 'error', Inactivo: 'neutro' },
    },
  ];
  return {
    ...base(d, 'Existencia de ítems', 'stock', true),
    filtros: filtroTexto(
      textoFiltro(
        'Ítems',
        valores(f.item).map((v) => d.items.find((i) => String(i.id) === v)?.nombre),
      ),
      textoFiltro('Categoría', valores(f.categoria)),
      textoFiltro(
        'Estado',
        valores(f.estado).map(
          (k) =>
            ({ disponible: 'Disponibles', bajo: 'Bajo el mínimo', sin: 'Sin stock', inactivo: 'Inactivos' })[k] ?? k,
        ),
      ),
      f.q && `Búsqueda: ${f.q}`,
    ),
    resumen: [
      { etiqueta: 'Ítems activos', valor: String(activos.length) },
      {
        etiqueta: 'Bajo el mínimo',
        valor: String(activos.filter((i) => i.stock <= i.stockMinimo && i.stock > 0).length),
      },
      { etiqueta: 'Sin stock', valor: String(activos.filter((i) => i.stock <= 0).length) },
    ],
    columnas,
    filas: lista.map((i) =>
      fila(i.id, [
        i.codigo,
        i.nombre,
        i.categoria,
        i.unidad,
        i.stock,
        i.stockMinimo,
        entro.get(i.id) ?? 0,
        salio.get(i.id) ?? 0,
        estadoDe(i),
      ]),
    ),
    totales: null,
  };
};

const personal = (d: DatosReporte, f: FiltrosReporte): ModeloReporte => {
  const vista = f.vista || 'ficha';
  const activos = d.personal.filter((p) => p.estado === 'ACTIVO' && hay(f.q, p.nombre, p.cargo, p.departamento, p.ci));
  const comun = base(d, 'Personal', 'personal', false);
  if (vista === 'cumples') {
    const lista = activos
      .filter((p) => p.fechaNacimiento)
      .map((p) => ({ p, dias: diasHastaCumple(p.fechaNacimiento!) }))
      .sort((a, b) => a.dias - b.dias);
    return {
      ...comun,
      titulo: 'Recepción · Cumpleaños del personal',
      filtros: filtroTexto(f.q && `Búsqueda: ${f.q}`),
      resumen: [
        { etiqueta: 'Con fecha registrada', valor: String(lista.length) },
        { etiqueta: `En ${DIAS_AVISO} días`, valor: String(lista.filter((x) => x.dias <= DIAS_AVISO).length) },
        { etiqueta: 'Sin fecha', valor: String(activos.length - lista.length) },
      ],
      columnas: [
        { titulo: 'Nombre', peso: 3, ancho: 30 },
        { titulo: 'Cargo', peso: 2, ancho: 24, ocultarMovil: true },
        { titulo: 'Nacimiento', tipo: 'fecha', peso: 1.4, ancho: 13 },
        { titulo: 'Cumple', tipo: 'entero', peso: 0.9, ancho: 8 },
        { titulo: 'Faltan (días)', tipo: 'entero', peso: 1.1, ancho: 12 },
      ],
      filas: lista.map(({ p, dias }) =>
        fila(p.id, [p.nombre, p.cargo, p.fechaNacimiento, edad(p.fechaNacimiento!) + (dias === 0 ? 0 : 1), dias]),
      ),
      totales: null,
    };
  }
  if (vista === 'licencias') {
    const lista = activos
      .filter((p) => p.licenciaVence)
      .map((p) => ({ p, dias: diasHasta(p.licenciaVence!) }))
      .sort((a, b) => a.dias - b.dias);
    return {
      ...comun,
      titulo: 'Recepción · Licencias de conducir',
      filtros: filtroTexto(f.q && `Búsqueda: ${f.q}`),
      resumen: [
        { etiqueta: 'Con licencia', valor: String(lista.length) },
        { etiqueta: 'Vencidas', valor: String(lista.filter((x) => x.dias < 0).length) },
        {
          etiqueta: `Vencen en ${DIAS_AVISO} días`,
          valor: String(lista.filter((x) => x.dias >= 0 && x.dias <= DIAS_AVISO).length),
        },
      ],
      columnas: [
        { titulo: 'Nombre', peso: 3, ancho: 30 },
        { titulo: 'Cargo', peso: 2, ancho: 24, ocultarMovil: true },
        { titulo: 'Vence', tipo: 'fecha', peso: 1.4, ancho: 13 },
        { titulo: 'Días', tipo: 'entero', peso: 0.9, ancho: 8 },
        { titulo: 'Estado', peso: 1.6, ancho: 16, tonos: { Vigente: 'ok', Vencida: 'error' } },
        { titulo: 'PDF licencia', peso: 1.2, ancho: 12, ocultarMovil: true },
      ],
      filas: lista.map(({ p, dias }) =>
        fila(p.id, [
          p.nombre,
          p.cargo,
          p.licenciaVence,
          dias,
          dias < 0 ? 'Vencida' : dias <= DIAS_AVISO ? estadoLicencia(p.licenciaVence).texto : 'Vigente',
          p.tieneLicencia ? 'Sí' : 'No',
        ]),
      ),
      totales: null,
    };
  }
  const columnas: ColumnaReporte[] = [
    { titulo: 'Nombre', peso: 3, ancho: 30 },
    { titulo: 'Cargo', peso: 2, ancho: 24, ocultarMovil: true },
    { titulo: 'Departamento', peso: 2, ancho: 22, ocultarMovil: true },
    { titulo: 'CI', peso: 1.3, ancho: 14, ocultarMovil: true },
    { titulo: 'Nacimiento', tipo: 'fecha', peso: 1.4, ancho: 13 },
    { titulo: 'Celular personal', peso: 1.6, ancho: 16 },
    { titulo: 'Celular corporativo', peso: 1.6, ancho: 18, ocultarMovil: true },
    { titulo: 'Emergencia', peso: 2.6, ancho: 30, ocultarMovil: true },
    { titulo: 'Carnet vence', tipo: 'fecha', peso: 1.4, ancho: 14, ocultarMovil: true },
    { titulo: 'Licencia vence', tipo: 'fecha', peso: 1.4, ancho: 14, ocultarMovil: true },
    { titulo: 'PDF carnet', peso: 1, ancho: 11, ocultarMovil: true },
    { titulo: 'PDF licencia', peso: 1, ancho: 12, ocultarMovil: true },
  ];
  return {
    ...comun,
    titulo: 'Recepción · Ficha del personal',
    filtros: filtroTexto(f.q && `Búsqueda: ${f.q}`),
    resumen: [
      { etiqueta: 'Personal activo', valor: String(activos.length) },
      {
        etiqueta: 'Sin celular',
        valor: String(activos.filter((p) => !p.celularPersonal && !p.celularCorporativo).length),
      },
      { etiqueta: 'Sin contacto de emergencia', valor: String(activos.filter((p) => !p.emergenciaNombre).length) },
    ],
    columnas,
    filas: activos.map((p) =>
      fila(p.id, [
        p.nombre,
        p.cargo,
        p.departamento,
        p.ci,
        p.fechaNacimiento,
        p.celularPersonal,
        p.celularCorporativo,
        [p.emergenciaNombre, p.emergenciaTelefono].filter(Boolean).join(' · ') || null,
        p.carnetVence,
        p.licenciaVence,
        p.tieneCarnet ? 'Sí' : 'No',
        p.tieneLicencia ? 'Sí' : 'No',
      ]),
    ),
    totales: null,
  };
};

const contactos = (d: DatosReporte, f: FiltrosReporte): ModeloReporte => {
  const lista = d.contactos.filter(
    (c) =>
      c.activo &&
      cumpleTexto(f.categoria, c.categoria) &&
      hay(f.q, c.nombre, c.empresa, c.cargo, c.telefono, c.telefono2, c.email),
  );
  return {
    ...base(d, 'Contactos', 'contactos', false),
    filtros: filtroTexto(
      textoFiltro(
        'Categoría',
        valores(f.categoria).map((k) => NOMBRE_CATEGORIA[k] ?? k),
      ),
      f.q && `Búsqueda: ${f.q}`,
    ),
    resumen: [
      { etiqueta: 'Contactos activos', valor: String(lista.length) },
      ...Object.keys(NOMBRE_CATEGORIA).map((k) => ({
        etiqueta: `${NOMBRE_CATEGORIA[k]}s`,
        valor: String(lista.filter((c) => c.categoria === k).length),
      })),
    ],
    columnas: [
      { titulo: 'Nombre', peso: 3, ancho: 30 },
      { titulo: 'Empresa', peso: 2.4, ancho: 26 },
      { titulo: 'Cargo', peso: 1.6, ancho: 18, ocultarMovil: true },
      { titulo: 'Categoría', peso: 1.4, ancho: 13 },
      { titulo: 'Teléfono', peso: 1.5, ancho: 15 },
      { titulo: 'Otro teléfono', peso: 1.5, ancho: 15, ocultarMovil: true },
      { titulo: 'Correo', peso: 2.6, ancho: 30, ocultarMovil: true },
      { titulo: 'Dirección', peso: 2.6, ancho: 32, ocultarMovil: true },
    ],
    filas: lista.map((c) =>
      fila(c.id, [
        c.nombre,
        c.empresa,
        c.cargo,
        NOMBRE_CATEGORIA[c.categoria] ?? c.categoria,
        c.telefono,
        c.telefono2,
        c.email,
        c.direccion,
      ]),
    ),
    totales: null,
  };
};

const resumen = (d: DatosReporte, f: FiltrosReporte): ModeloReporte => {
  const docs = d.documentos;
  const eV = d.entradas.filter((x) => !x.anulada);
  const sV = d.salidas.filter((x) => !x.anulada);
  const entregado = new Map<string, { n: number; unidad: string }>();
  sV.forEach((x) => entregado.set(x.item, { n: (entregado.get(x.item)?.n ?? 0) + x.cantidad, unidad: x.unidad }));
  const topEntregado = [...entregado.entries()].sort((a, b) => b[1].n - a[1].n).slice(0, 5);
  const activos = d.items.filter((i) => i.activo);
  const pers = d.personal.filter((p) => p.estado === 'ACTIVO');
  const lic = pers.filter((p) => p.licenciaVence).map((p) => diasHasta(p.licenciaVence!));
  const cumples = pers.filter((p) => p.fechaNacimiento).map((p) => diasHastaCumple(p.fechaNacimiento!));
  const filas: FilaReporte[] = [];
  const add = (area: string, concepto: string, n: number) =>
    filas.push(fila(`${area}-${concepto}`, [area, concepto, n]));
  add('Documentos', 'Recibidos', docs.filter((x) => x.direccion === 'recibido').length);
  add('Documentos', 'Enviados', docs.filter((x) => x.direccion === 'enviado').length);
  add('Inventario', 'Entradas registradas', new Set(eV.map((x) => x.id)).size);
  add('Inventario', 'Salidas registradas', new Set(sV.map((x) => x.id)).size);
  topEntregado.forEach(([item, v]) =>
    add('Inventario', `Más entregado: ${item} (${v.unidad})`, Math.round(v.n * 100) / 100),
  );
  add('Inventario', 'Ítems bajo el mínimo (hoy)', activos.filter((i) => i.stock <= i.stockMinimo).length);
  add('Personal', 'Licencias vencidas', lic.filter((x) => x < 0).length);
  add('Personal', `Licencias que vencen en ${DIAS_AVISO} días`, lic.filter((x) => x >= 0 && x <= DIAS_AVISO).length);
  add('Personal', `Cumpleaños en ${DIAS_AVISO} días`, cumples.filter((x) => x <= DIAS_AVISO).length);
  add(
    'Personal',
    'Fichas sin celular o sin emergencia',
    pers.filter((p) => (!p.celularPersonal && !p.celularCorporativo) || !p.emergenciaNombre).length,
  );
  add('Contactos', 'Contactos activos', d.contactos.filter((c) => c.activo).length);
  return {
    ...base(d, 'Resumen del período', 'resumen', true),
    filtros: filtroTexto(f.q && `Búsqueda: ${f.q}`),
    resumen: [
      { etiqueta: 'Documentos', valor: String(docs.length) },
      { etiqueta: 'Entradas', valor: String(new Set(eV.map((x) => x.id)).size) },
      { etiqueta: 'Salidas', valor: String(new Set(sV.map((x) => x.id)).size) },
      { etiqueta: 'Bajo el mínimo', valor: String(activos.filter((i) => i.stock <= i.stockMinimo).length) },
    ],
    columnas: [
      {
        titulo: 'Área',
        peso: 1.5,
        ancho: 14,
        tonos: { Documentos: 'info', Inventario: 'ok', Personal: 'aviso', Contactos: 'neutro' },
      },
      { titulo: 'Concepto', peso: 5, ancho: 52 },
      { titulo: 'Cantidad', tipo: 'decimal', peso: 1.2, ancho: 12 },
    ],
    filas: filas.filter((x) => hay(f.q, String(x.celdas[0]), String(x.celdas[1]))),
    totales: null,
  };
};

export const armarReporte = (clave: ClaveReporte, d: DatosReporte, f: FiltrosReporte): ModeloReporte => {
  switch (clave) {
    case 'documentos':
      return documentos(d, f);
    case 'movimientos':
      return movimientos(d, f);
    case 'entradas':
      return entradas(d, f);
    case 'salidas':
      return salidas(d, f);
    case 'stock':
      return stock(d, f);
    case 'personal':
      return personal(d, f);
    case 'contactos':
      return contactos(d, f);
    default:
      return resumen(d, f);
  }
};

export interface DefFiltro {
  campo: keyof FiltrosReporte;
  etiqueta: string;
  todos: string;
  opciones: OpcionMultiple[];
  unica?: boolean;
}

const unicos = (x: (string | null | undefined)[]): string[] =>
  [...new Set(x.filter((t): t is string => !!t && !!t.trim()))].sort((a, b) => a.localeCompare(b, 'es'));
const comoOpciones = (x: string[]): OpcionMultiple[] => x.map((t) => ({ valor: t, texto: t }));

export const defFiltros = (clave: ClaveReporte, d: DatosReporte | null): Record<ClaveFiltro, DefFiltro> => {
  const items = d?.items ?? [];
  const categoriasItems = unicos(items.map((i) => i.categoria));
  const esContactos = clave === 'contactos';
  const personasSalida = unicos((d?.salidas ?? []).map((x) => x.entregadoA));
  const proveedores = unicos((d?.entradas ?? []).map((x) => x.contacto));
  const contrapartes = unicos((d?.documentos ?? []).map((x) => contraparte(x)));
  const personalDocs = unicos((d?.documentos ?? []).flatMap((x) => [x.recibidoPor, x.dirigidoA]));
  const personalSegun: Record<string, { etiqueta: string; todos: string; lista: string[] }> = {
    documentos: { etiqueta: 'Personal', todos: 'Todo el personal', lista: personalDocs },
    salidas: { etiqueta: 'Recibe', todos: 'Todo el personal', lista: personasSalida },
    movimientos: {
      etiqueta: 'Persona o proveedor',
      todos: 'Todos',
      lista: unicos([...personasSalida, ...proveedores]),
    },
  };
  const per = personalSegun[clave] ?? personalSegun.salidas;
  return {
    direccion: {
      campo: 'direccion',
      etiqueta: 'Movimiento',
      todos: 'Recibidos y enviados',
      opciones: [
        { valor: 'recibido', texto: 'Recibidos' },
        { valor: 'enviado', texto: 'Enviados' },
      ],
    },
    estado: {
      campo: 'estado',
      etiqueta: 'Estado',
      todos: 'Todos',
      opciones:
        clave === 'stock'
          ? [
              { valor: 'disponible', texto: 'Disponibles' },
              { valor: 'bajo', texto: 'Bajo el mínimo' },
              { valor: 'sin', texto: 'Sin stock' },
              { valor: 'inactivo', texto: 'Inactivos' },
            ]
          : [
              { valor: 'vigente', texto: 'Vigentes' },
              { valor: 'anulado', texto: 'Anulados' },
            ],
    },
    item: {
      campo: 'item',
      etiqueta: 'Ítems',
      todos: 'Todos los ítems',
      opciones: items.map((i) => ({ valor: String(i.id), texto: `${i.codigo} · ${i.nombre}` })),
    },
    categoria: esContactos
      ? {
          campo: 'categoria',
          etiqueta: 'Categoría',
          todos: 'Todas',
          opciones: [
            { valor: 'proveedor', texto: 'Proveedores' },
            { valor: 'cliente', texto: 'Clientes' },
            { valor: 'institucion', texto: 'Instituciones' },
            { valor: 'otro', texto: 'Otros' },
          ],
        }
      : { campo: 'categoria', etiqueta: 'Categoría', todos: 'Todas', opciones: comoOpciones(categoriasItems) },
    contacto:
      clave === 'entradas'
        ? {
            campo: 'contacto',
            etiqueta: 'Proveedor',
            todos: 'Todos los proveedores',
            opciones: comoOpciones(proveedores),
          }
        : { campo: 'contacto', etiqueta: 'De / Para', todos: 'Todos', opciones: comoOpciones(contrapartes) },
    personal: { campo: 'personal', etiqueta: per.etiqueta, todos: per.todos, opciones: comoOpciones(per.lista) },
  };
};

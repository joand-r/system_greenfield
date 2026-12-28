export type ClaveReporte = 'movimientos' | 'entradas' | 'salidas' | 'equipos' | 'lotes' | 'combustible';

export type ClaveFiltro =
  | 'item'
  | 'clase'
  | 'deposito'
  | 'tipo'
  | 'proveedor'
  | 'condicion'
  | 'pago'
  | 'destino'
  | 'estado'
  | 'equipo'
  | 'lote'
  | 'labor'
  | 'operador'
  | 'lleno';

export interface Opcion {
  valor: string;
  texto: string;
}

export interface DefReporte {
  clave: ClaveReporte;
  titulo: string;
  filtros: ClaveFiltro[];
  vistas?: Opcion[];
  tipos?: { etiqueta: string; opciones: Opcion[] };
  etiquetaDeposito?: string;
}

export const REPORTES: DefReporte[] = [
  {
    clave: 'movimientos',
    titulo: 'Movimientos de ítems',
    filtros: ['item', 'clase', 'deposito', 'tipo'],
    tipos: {
      etiqueta: 'Movimiento',
      opciones: [
        { valor: 'entrada', texto: 'Entradas' },
        { valor: 'devolucion', texto: 'Devoluciones' },
        { valor: 'salida', texto: 'Salidas' },
        { valor: 'carga', texto: 'Cargas de combustible' },
        { valor: 'traspaso', texto: 'Traspasos' },
        { valor: 'ajuste', texto: 'Ajustes' },
        { valor: 'incidente', texto: 'Incidentes' },
      ],
    },
  },
  { clave: 'entradas', titulo: 'Entradas', filtros: ['item', 'clase', 'deposito', 'proveedor', 'condicion', 'pago'] },
  {
    clave: 'salidas',
    titulo: 'Salidas',
    filtros: ['item', 'clase', 'deposito', 'destino', 'equipo', 'lote', 'labor', 'estado'],
  },
  {
    clave: 'equipos',
    titulo: 'Por equipo',
    filtros: ['equipo', 'tipo', 'lote', 'labor'],
    vistas: [
      { valor: 'resumen', texto: 'Resumen' },
      { valor: 'detalle', texto: 'Detalle' },
    ],
    tipos: {
      etiqueta: 'Concepto',
      opciones: [
        { valor: 'consumible', texto: 'Consumibles' },
        { valor: 'combustible', texto: 'Combustible' },
        { valor: 'mantenimiento', texto: 'Mantenimientos' },
        { valor: 'uso', texto: 'Uso (bitácora)' },
      ],
    },
  },
  {
    clave: 'lotes',
    titulo: 'Por lote',
    filtros: ['lote', 'labor', 'equipo', 'tipo'],
    vistas: [
      { valor: 'resumen', texto: 'Por lote' },
      { valor: 'labor', texto: 'Por labor' },
      { valor: 'detalle', texto: 'Detalle' },
    ],
    tipos: {
      etiqueta: 'Concepto',
      opciones: [
        { valor: 'consumible', texto: 'Consumibles' },
        { valor: 'combustible', texto: 'Combustible' },
      ],
    },
  },
  {
    clave: 'combustible',
    titulo: 'Combustible',
    filtros: ['equipo', 'operador', 'deposito', 'lote', 'labor', 'lleno'],
    vistas: [
      { valor: 'cargas', texto: 'Cargas' },
      { valor: 'equipos', texto: 'Por equipo' },
      { valor: 'tanques', texto: 'Por tanque' },
    ],
    etiquetaDeposito: 'Tanque',
  },
];

export interface FiltrosReporte {
  desde: string;
  hasta: string;
  propiedadId: string;
  q: string;
  itemId: string;
  clase: string;
  depositoId: string;
  tipo: string;
  proveedorId: string;
  condicion: string;
  pago: string;
  destino: string;
  estado: string;
  equipoId: string;
  loteId: string;
  labor: string;
  operadorId: string;
  lleno: string;
  campanaId: string;
  vista: string;
}

export const FILTROS_VACIOS: Omit<FiltrosReporte, 'desde' | 'hasta'> = {
  propiedadId: '',
  q: '',
  itemId: '',
  clase: '',
  depositoId: '',
  tipo: '',
  proveedorId: '',
  condicion: '',
  pago: '',
  destino: '',
  estado: '',
  equipoId: '',
  loteId: '',
  labor: '',
  operadorId: '',
  lleno: '',
  campanaId: '',
  vista: '',
};

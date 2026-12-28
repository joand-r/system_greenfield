import type { IconType } from 'react-icons';
import { VscBook, VscGraph, VscNote, VscTag, VscVerified } from 'react-icons/vsc';

export type TipoDoc = 'padron' | 'licencia' | 'contrato' | 'avaluo' | 'marca';
export type EstadoDoc = 'VIGENTE' | 'POR_VENCER' | 'VENCIDO' | 'EN_TRAMITE' | 'ARCHIVADO';
export type TonoEstado = 'ok' | 'aviso' | 'peligro' | 'info' | 'neutro';

export interface CampoTipo {
  clave: string;
  etiqueta: string;
  tipo: 'texto' | 'dinero' | 'fecha' | 'numero' | 'si_no' | 'lugar' | 'foto' | 'factura';
  ayuda?: string;
}

export interface MetaTipo {
  id: TipoDoc;
  slug: string;
  titulo: string;
  plural: string;
  descripcion: string;
  icono: IconType;
  aviso: number;
  color: string;
  chip: string;
  campos: CampoTipo[];
}

export const TIPOS: Record<TipoDoc, MetaTipo> = {
  padron: {
    id: 'padron',
    slug: 'padrones',
    titulo: 'Padrón',
    plural: 'Padrones',
    icono: VscBook,
    aviso: 60,
    color: '#0ea5e9',
    descripcion: 'Un padrón del SENASAG por tipo de producto. Se renueva y cada renovación queda guardada.',
    chip: 'bg-sky-500/10 text-sky-600 dark:text-sky-400',
    campos: [],
  },
  licencia: {
    id: 'licencia',
    slug: 'licencias',
    titulo: 'Licencia',
    plural: 'Licencias',
    icono: VscVerified,
    aviso: 90,
    color: '#2f9e6e',
    descripcion: 'Licencias de funcionamiento, ambientales y sanitarias. Se renuevan y cada renovación queda guardada.',
    chip: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
    campos: [],
  },
  contrato: {
    id: 'contrato',
    slug: 'contratos',
    titulo: 'Contrato de alquiler',
    plural: 'Contratos de alquiler',
    icono: VscNote,
    aviso: 60,
    color: '#a78bfa',
    descripcion:
      'Un contrato por lugar alquilado (oficina, almacén, center u otro). Se renueva y cada renovación queda guardada.',
    chip: 'bg-violet-500/10 text-violet-600 dark:text-violet-400',
    campos: [
      { clave: 'tipo_lugar', etiqueta: 'Tipo de lugar', tipo: 'lugar' },
      { clave: 'ubicacion', etiqueta: 'Dirección', tipo: 'texto' },
      { clave: 'foto', etiqueta: 'Imagen del lugar', tipo: 'foto' },
      { clave: 'nro', etiqueta: 'Nro', tipo: 'texto' },
      { clave: 'fecha_pago', etiqueta: 'Fecha de pago', tipo: 'fecha' },
      { clave: 'monto', etiqueta: 'Monto (Bs)', tipo: 'dinero' },
      { clave: 'factura', etiqueta: 'Con o sin factura', tipo: 'factura' },
    ],
  },
  avaluo: {
    id: 'avaluo',
    slug: 'avaluos',
    titulo: 'Avalúo',
    plural: 'Avalúos',
    icono: VscGraph,
    aviso: 0,
    color: '#f59e0b',
    descripcion: 'Tasaciones de inmuebles y lotes hechas por bancos o peritos, con sus 5 valores.',
    chip: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
    campos: [],
  },
  marca: {
    id: 'marca',
    slug: 'marcas',
    titulo: 'Marca registrada',
    plural: 'Marcas registradas',
    icono: VscTag,
    aviso: 0,
    color: '#ec4899',
    descripcion: 'Marcas, logotipos y etiquetas registradas.',
    chip: 'bg-pink-500/10 text-pink-600 dark:text-pink-400',
    campos: [],
  },
};

export const TIPOS_LICENCIA = [
  'Licencia de funcionamiento',
  'Licencia ambiental',
  'Licencia sanitaria',
  'Licencia de operación',
  'Otra licencia',
];
export const TIPOS_MARCA = ['Denominativa', 'Figurativa', 'Mixta', 'Lema comercial'];

export const ORDEN_TIPOS: TipoDoc[] = ['padron', 'licencia', 'contrato', 'avaluo', 'marca'];
export const tipoDeSlug = (slug?: string): TipoDoc | undefined => ORDEN_TIPOS.find((t) => TIPOS[t].slug === slug);

export interface Archivo {
  nombre: string;
  formato: 'PDF' | 'JPG' | 'PNG';
  kb: number;
  paginas?: number;
}
export interface Version {
  version: string;
  fecha: string;
  nota: string;
  por: string;
}
export interface Acceso {
  docId: number;
  quien: string;
  accion: 'Abrió' | 'Descargó' | 'Editó' | 'Subió';
  cuando: string;
}

export interface Inmueble {
  id: number;
  codigo: string;
  nombre: string;
  ubicacion: string;
  superficie: string;
  foto: boolean;
}

export type EstadoAvaluo = 'EN_PROCESO' | 'EVALUADO';

export const VALORES_AVALUO: { clave: string; etiqueta: string }[] = [
  { clave: 'comercial', etiqueta: 'Valor comercial' },
  { clave: 'reposicion', etiqueta: 'Valor de reposición' },
  { clave: 'impositivo', etiqueta: 'Valor impositivo de la anterior gestión' },
  { clave: 'realizacion', etiqueta: 'Valor neto de realización' },
  { clave: 'venta_rapida', etiqueta: 'Valor estimado de venta rápida' },
];

export interface ValorAvaluo {
  bs: number | null;
  usd: number | null;
}

export interface AvaluoDatos {
  estado: EstadoAvaluo;
  fechaTasacion: string | null;
  fechaInforme: string | null;
  inmuebleId: number;
  banco: string;
  tipoCambio: number | null;
  valores: Record<string, ValorAvaluo>;
}

export const TIPO_CAMBIO_EJEMPLO = 6.86;

export const INMUEBLES: Inmueble[] = [
  {
    id: 1,
    codigo: 'INM-001',
    nombre: 'Predio Las Palmas',
    ubicacion: 'Zona norte (ejemplo)',
    superficie: '120 ha',
    foto: true,
  },
  {
    id: 2,
    codigo: 'INM-002',
    nombre: 'Oficina central',
    ubicacion: 'Centro (ejemplo)',
    superficie: '240 m²',
    foto: true,
  },
  {
    id: 3,
    codigo: 'INM-003',
    nombre: 'Almacén norte',
    ubicacion: 'Parque industrial (ejemplo)',
    superficie: '900 m²',
    foto: true,
  },
  {
    id: 4,
    codigo: 'INM-004',
    nombre: 'Lote 4 · Sector B',
    ubicacion: 'Zona este (ejemplo)',
    superficie: '35 ha',
    foto: false,
  },
  {
    id: 5,
    codigo: 'INM-005',
    nombre: 'Vivienda técnica',
    ubicacion: 'Zona sur (ejemplo)',
    superficie: '180 m²',
    foto: true,
  },
  {
    id: 6,
    codigo: 'INM-006',
    nombre: 'Edificio de planta',
    ubicacion: 'Parque industrial (ejemplo)',
    superficie: '1.400 m²',
    foto: false,
  },
];
export const inmuebleDe = (id: number | undefined): Inmueble | undefined => INMUEBLES.find((i) => i.id === id);

export interface Renovacion {
  id: number;
  fechaCaducidad: string;
  archivo: Archivo;
  registrada: string;
  monto?: string;
}

export interface DocPatrimonio {
  id: number;
  codigo: string;
  tipo: TipoDoc;
  nombre: string;
  entidad: string;
  emision: string | null;
  vence: string | null;
  base?: 'EN_TRAMITE' | 'ARCHIVADO';
  responsable: string;
  relacionado: string;
  monto?: number;
  datos: Record<string, string>;
  avaluo?: AvaluoDatos;
  subtipo?: string;
  renovaciones?: Renovacion[];
  archivos: Archivo[];
  versiones: Version[];
}

const hoyMs = () => {
  const h = new Date();
  h.setHours(0, 0, 0, 0);
  return h.getTime();
};
export const iso = (dias: number): string => {
  const d = new Date(hoyMs() + dias * 86400000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export const PERSONAL_GERENCIA = ['Rosa Ejemplo', 'Luis Muestra', 'Ana Demo'];
const RESP = { general: PERSONAL_GERENCIA[0], legal: PERSONAL_GERENCIA[1], conta: PERSONAL_GERENCIA[2] };

const DOCUMENTOS_BASE: DocPatrimonio[] = [
  {
    id: 1,
    codigo: 'PAD-001',
    tipo: 'padron',
    nombre: 'Padrón',
    subtipo: 'Insecticidas',
    entidad: 'SENASAG (ejemplo)',
    emision: null,
    vence: null,
    responsable: '',
    relacionado: '',
    datos: {},
    archivos: [],
    versiones: [],
    renovaciones: [
      {
        id: 3,
        fechaCaducidad: iso(165),
        archivo: { nombre: 'padron-insecticidas-2026.pdf', formato: 'PDF', kb: 840, paginas: 2 },
        registrada: iso(-200),
      },
      {
        id: 2,
        fechaCaducidad: iso(-200),
        archivo: { nombre: 'padron-insecticidas-2025.pdf', formato: 'PDF', kb: 820, paginas: 2 },
        registrada: iso(-565),
      },
      {
        id: 1,
        fechaCaducidad: iso(-565),
        archivo: { nombre: 'padron-insecticidas-2024.pdf', formato: 'PDF', kb: 800, paginas: 2 },
        registrada: iso(-930),
      },
    ],
  },
  {
    id: 2,
    codigo: 'PAD-002',
    tipo: 'padron',
    nombre: 'Padrón',
    subtipo: 'Herbicidas',
    entidad: 'SENASAG (ejemplo)',
    emision: null,
    vence: null,
    responsable: '',
    relacionado: '',
    datos: {},
    archivos: [],
    versiones: [],
    renovaciones: [
      {
        id: 2,
        fechaCaducidad: iso(25),
        archivo: { nombre: 'padron-herbicidas-2026.pdf', formato: 'PDF', kb: 610, paginas: 2 },
        registrada: iso(-340),
      },
      {
        id: 1,
        fechaCaducidad: iso(-340),
        archivo: { nombre: 'padron-herbicidas-2025.pdf', formato: 'PDF', kb: 600, paginas: 2 },
        registrada: iso(-705),
      },
    ],
  },
  {
    id: 3,
    codigo: 'PAD-003',
    tipo: 'padron',
    nombre: 'Padrón',
    subtipo: 'Fertilizantes',
    entidad: 'SENASAG (ejemplo)',
    emision: null,
    vence: null,
    responsable: '',
    relacionado: '',
    datos: {},
    archivos: [],
    versiones: [],
    renovaciones: [
      {
        id: 1,
        fechaCaducidad: iso(-12),
        archivo: { nombre: 'padron-fertilizantes-2025.pdf', formato: 'PDF', kb: 590, paginas: 2 },
        registrada: iso(-377),
      },
    ],
  },
  {
    id: 4,
    codigo: 'PAD-004',
    tipo: 'padron',
    nombre: 'Padrón',
    subtipo: 'Fungicidas',
    entidad: 'SENASAG (ejemplo)',
    emision: null,
    vence: null,
    responsable: '',
    relacionado: '',
    datos: {},
    archivos: [],
    versiones: [],
    renovaciones: [
      {
        id: 1,
        fechaCaducidad: iso(300),
        archivo: { nombre: 'padron-fungicidas-2026.pdf', formato: 'PDF', kb: 560, paginas: 2 },
        registrada: iso(-65),
      },
    ],
  },
  {
    id: 22,
    codigo: 'PAD-005',
    tipo: 'padron',
    nombre: 'Padrón',
    subtipo: 'Coadyuvantes',
    entidad: 'SENASAG (ejemplo)',
    emision: null,
    vence: null,
    responsable: '',
    relacionado: '',
    datos: {},
    archivos: [],
    versiones: [],
    renovaciones: [
      {
        id: 2,
        fechaCaducidad: iso(88),
        archivo: { nombre: 'padron-coadyuvantes-2026.pdf', formato: 'PDF', kb: 540, paginas: 2 },
        registrada: iso(-277),
      },
      {
        id: 1,
        fechaCaducidad: iso(-277),
        archivo: { nombre: 'padron-coadyuvantes-2025.pdf', formato: 'PDF', kb: 530, paginas: 2 },
        registrada: iso(-642),
      },
    ],
  },

  {
    id: 5,
    codigo: 'LIC-001',
    tipo: 'licencia',
    nombre: 'Licencia de funcionamiento · Oficina central',
    subtipo: 'Licencia de funcionamiento',
    entidad: '',
    emision: null,
    vence: null,
    responsable: '',
    relacionado: '',
    datos: {},
    archivos: [],
    versiones: [],
    renovaciones: [
      {
        id: 3,
        fechaCaducidad: iso(48),
        archivo: { nombre: 'funcionamiento-oficina-2026.pdf', formato: 'PDF', kb: 720, paginas: 1 },
        registrada: iso(-317),
      },
      {
        id: 2,
        fechaCaducidad: iso(-317),
        archivo: { nombre: 'funcionamiento-oficina-2025.pdf', formato: 'PDF', kb: 700, paginas: 1 },
        registrada: iso(-682),
      },
      {
        id: 1,
        fechaCaducidad: iso(-682),
        archivo: { nombre: 'funcionamiento-oficina-2024.pdf', formato: 'PDF', kb: 690, paginas: 1 },
        registrada: iso(-1047),
      },
    ],
  },
  {
    id: 6,
    codigo: 'LIC-002',
    tipo: 'licencia',
    nombre: 'Licencia ambiental · Planta de insumos',
    subtipo: 'Licencia ambiental',
    entidad: '',
    emision: null,
    vence: null,
    responsable: '',
    relacionado: '',
    datos: {},
    archivos: [],
    versiones: [],
    renovaciones: [
      {
        id: 1,
        fechaCaducidad: iso(420),
        archivo: { nombre: 'ambiental-planta.pdf', formato: 'PDF', kb: 1900, paginas: 14 },
        registrada: iso(-300),
      },
    ],
  },
  {
    id: 7,
    codigo: 'LIC-003',
    tipo: 'licencia',
    nombre: 'Licencia sanitaria · Almacén norte',
    subtipo: 'Licencia sanitaria',
    entidad: '',
    emision: null,
    vence: null,
    responsable: '',
    relacionado: '',
    datos: {},
    archivos: [],
    versiones: [],
    renovaciones: [
      {
        id: 2,
        fechaCaducidad: iso(9),
        archivo: { nombre: 'sanitaria-almacen-2026.pdf', formato: 'PDF', kb: 510, paginas: 1 },
        registrada: iso(-356),
      },
      {
        id: 1,
        fechaCaducidad: iso(-356),
        archivo: { nombre: 'sanitaria-almacen-2025.pdf', formato: 'PDF', kb: 500, paginas: 1 },
        registrada: iso(-721),
      },
    ],
  },
  {
    id: 8,
    codigo: 'LIC-004',
    tipo: 'licencia',
    nombre: 'Licencia de operación · Estación de servicio',
    subtipo: 'Licencia de operación',
    entidad: '',
    emision: null,
    vence: null,
    responsable: '',
    relacionado: '',
    datos: {},
    archivos: [],
    versiones: [],
    renovaciones: [
      {
        id: 1,
        fechaCaducidad: iso(-20),
        archivo: { nombre: 'operacion-estacion.pdf', formato: 'PDF', kb: 1200, paginas: 9 },
        registrada: iso(-385),
      },
    ],
  },

  {
    id: 9,
    codigo: 'CON-001',
    tipo: 'contrato',
    nombre: 'Alquiler · Oficina central',
    entidad: 'Inmobiliaria Ejemplo S.R.L.',
    emision: iso(-155),
    vence: iso(210),
    responsable: RESP.legal,
    relacionado: 'Oficina central',
    monto: 8500,
    datos: {
      nro: 'AL-2026-01',
      tipo_lugar: 'Oficina',
      ubicacion: 'Calle Ejemplo 123, piso 3 · Centro',
      foto: 'Sí',
      fecha_pago: iso(5),
      monto: 'Bs 8.500',
      factura: 'Con factura',
    },
    archivos: [],
    versiones: [],
    renovaciones: [
      {
        id: 2,
        fechaCaducidad: iso(210),
        monto: 'Bs 8.500',
        archivo: { nombre: 'contrato-oficina-central-2026.pdf', formato: 'PDF', kb: 2300, paginas: 11 },
        registrada: iso(-155),
      },
      {
        id: 1,
        fechaCaducidad: iso(-155),
        monto: 'Bs 7.800',
        archivo: { nombre: 'contrato-oficina-central-2025.pdf', formato: 'PDF', kb: 2100, paginas: 10 },
        registrada: iso(-520),
      },
    ],
  },
  {
    id: 10,
    codigo: 'CON-002',
    tipo: 'contrato',
    nombre: 'Alquiler · Terreno Los Almendros',
    entidad: 'Propietario de ejemplo',
    emision: iso(-327),
    vence: iso(38),
    responsable: RESP.general,
    relacionado: 'Los Almendros',
    monto: 12500,
    datos: {
      nro: 'AL-2026-02',
      tipo_lugar: 'Otro',
      tipo_otro: 'Terreno agrícola',
      ubicacion: 'Camino a Los Almendros, km 12',
      foto: 'Sí',
      fecha_pago: iso(12),
      monto: 'Bs 12.500',
      factura: 'Sin factura',
    },
    archivos: [],
    versiones: [],
    renovaciones: [
      {
        id: 2,
        fechaCaducidad: iso(38),
        monto: 'Bs 12.500',
        archivo: { nombre: 'contrato-los-almendros-2026.pdf', formato: 'PDF', kb: 3100, paginas: 15 },
        registrada: iso(-327),
      },
      {
        id: 1,
        fechaCaducidad: iso(-327),
        monto: 'Bs 11.800',
        archivo: { nombre: 'contrato-los-almendros-2025.pdf', formato: 'PDF', kb: 2900, paginas: 14 },
        registrada: iso(-692),
      },
    ],
  },
  {
    id: 11,
    codigo: 'CON-003',
    tipo: 'contrato',
    nombre: 'Alquiler · Depósito sur',
    entidad: 'Depósitos del Sur (ejemplo)',
    emision: iso(-370),
    vence: iso(-5),
    responsable: RESP.conta,
    relacionado: 'Depósito sur',
    monto: 4200,
    datos: {
      nro: 'AL-2026-03',
      tipo_lugar: 'Almacén',
      ubicacion: 'Parque industrial, galpón 4',
      fecha_pago: iso(-2),
      monto: 'Bs 4.200',
      factura: 'Con factura',
    },
    archivos: [],
    versiones: [],
    renovaciones: [
      {
        id: 1,
        fechaCaducidad: iso(-5),
        monto: 'Bs 4.200',
        archivo: { nombre: 'contrato-deposito-sur.pdf', formato: 'PDF', kb: 1800, paginas: 8 },
        registrada: iso(-370),
      },
    ],
  },
  {
    id: 12,
    codigo: 'CON-004',
    tipo: 'contrato',
    nombre: 'Alquiler · Vivienda técnica',
    entidad: 'Propietaria de ejemplo',
    emision: iso(-100),
    vence: iso(520),
    responsable: RESP.conta,
    relacionado: 'Vivienda técnica',
    monto: 2800,
    datos: {
      nro: 'AL-2026-04',
      tipo_lugar: 'Otro',
      tipo_otro: 'Vivienda',
      ubicacion: 'Zona sur, calle 5 Nº 220',
      foto: 'Sí',
      fecha_pago: iso(20),
      monto: 'Bs 2.800',
      factura: 'Con factura',
    },
    archivos: [],
    versiones: [],
    renovaciones: [
      {
        id: 1,
        fechaCaducidad: iso(520),
        monto: 'Bs 2.800',
        archivo: { nombre: 'contrato-vivienda.pdf', formato: 'PDF', kb: 1500, paginas: 6 },
        registrada: iso(-100),
      },
    ],
  },

  {
    id: 13,
    codigo: 'AVA-001',
    tipo: 'avaluo',
    nombre: 'Avalúo · Predio Las Palmas',
    entidad: 'Banco de ejemplo A',
    emision: iso(-120),
    vence: null,
    responsable: RESP.general,
    relacionado: 'Predio Las Palmas',
    monto: 2920000,
    datos: {},
    avaluo: {
      estado: 'EVALUADO',
      fechaTasacion: iso(-132),
      fechaInforme: iso(-120),
      inmuebleId: 1,
      banco: 'Banco de ejemplo A',
      tipoCambio: 6.86,
      valores: {
        comercial: { bs: 2920000, usd: 425656 },
        reposicion: { bs: 2750000, usd: 400875 },
        impositivo: { bs: 61000, usd: 8892 },
        realizacion: { bs: 2480000, usd: 361516 },
        venta_rapida: { bs: 2050000, usd: 298834 },
      },
    },
    archivos: [{ nombre: 'avaluo-las-palmas.pdf', formato: 'PDF', kb: 4200, paginas: 28 }],
    versiones: [{ version: 'v1', fecha: iso(-120), nota: 'Informe recibido del banco', por: RESP.general }],
  },
  {
    id: 14,
    codigo: 'AVA-002',
    tipo: 'avaluo',
    nombre: 'Avalúo · Almacén norte',
    entidad: 'Banco de ejemplo B',
    emision: iso(-400),
    vence: null,
    responsable: RESP.conta,
    relacionado: 'Almacén norte',
    monto: 1250000,
    datos: {},
    avaluo: {
      estado: 'EVALUADO',
      fechaTasacion: iso(-410),
      fechaInforme: iso(-400),
      inmuebleId: 3,
      banco: 'Banco de ejemplo B',
      tipoCambio: 6.96,
      valores: {
        comercial: { bs: 1250000, usd: 179598 },
        reposicion: { bs: 1480000, usd: 212644 },
        impositivo: { bs: 38000, usd: 5460 },
        realizacion: { bs: 1040000, usd: 149425 },
        venta_rapida: { bs: 880000, usd: 126437 },
      },
    },
    archivos: [{ nombre: 'avaluo-almacen-norte.pdf', formato: 'PDF', kb: 2600, paginas: 19 }],
    versiones: [{ version: 'v1', fecha: iso(-400), nota: 'Informe recibido del banco', por: RESP.conta }],
  },
  {
    id: 15,
    codigo: 'AVA-003',
    tipo: 'avaluo',
    nombre: 'Avalúo · Oficina central',
    entidad: 'Banco de ejemplo C',
    emision: iso(-60),
    vence: null,
    responsable: RESP.general,
    relacionado: 'Oficina central',
    monto: 1800000,
    datos: {},
    avaluo: {
      estado: 'EVALUADO',
      fechaTasacion: iso(-70),
      fechaInforme: iso(-60),
      inmuebleId: 2,
      banco: 'Banco de ejemplo C',
      tipoCambio: 6.86,
      valores: {
        comercial: { bs: 1800000, usd: 262391 },
        reposicion: { bs: 2050000, usd: 298834 },
        impositivo: { bs: 52000, usd: 7580 },
        realizacion: { bs: 1500000, usd: 218659 },
        venta_rapida: { bs: 1260000, usd: 183673 },
      },
    },
    archivos: [{ nombre: 'avaluo-oficina.pdf', formato: 'PDF', kb: 1700, paginas: 12 }],
    versiones: [{ version: 'v1', fecha: iso(-60), nota: 'Informe recibido del banco', por: RESP.general }],
  },
  {
    id: 21,
    codigo: 'AVA-006',
    tipo: 'avaluo',
    nombre: 'Avalúo · Predio Las Palmas',
    entidad: 'Banco de ejemplo B',
    emision: iso(-505),
    vence: null,
    responsable: RESP.general,
    relacionado: 'Predio Las Palmas',
    monto: 2610000,
    datos: {},
    avaluo: {
      estado: 'EVALUADO',
      fechaTasacion: iso(-520),
      fechaInforme: iso(-505),
      inmuebleId: 1,
      banco: 'Banco de ejemplo B',
      tipoCambio: 6.96,
      valores: {
        comercial: { bs: 2610000, usd: 375000 },
        reposicion: { bs: 2480000, usd: 356322 },
        impositivo: { bs: 55000, usd: 7902 },
        realizacion: { bs: 2200000, usd: 316092 },
        venta_rapida: { bs: 1850000, usd: 265805 },
      },
    },
    archivos: [{ nombre: 'avaluo-las-palmas-anterior.pdf', formato: 'PDF', kb: 3900, paginas: 26 }],
    versiones: [{ version: 'v1', fecha: iso(-505), nota: 'Informe recibido del banco', por: RESP.general }],
  },
  {
    id: 19,
    codigo: 'AVA-004',
    tipo: 'avaluo',
    nombre: 'Avalúo · Lote 4 · Sector B',
    entidad: 'Banco de ejemplo A',
    emision: iso(-8),
    vence: null,
    base: 'EN_TRAMITE',
    responsable: RESP.general,
    relacionado: 'Lote 4 · Sector B',
    datos: {},
    avaluo: {
      estado: 'EN_PROCESO',
      fechaTasacion: iso(-8),
      fechaInforme: null,
      inmuebleId: 4,
      banco: 'Banco de ejemplo A',
      tipoCambio: null,
      valores: {
        comercial: { bs: null, usd: null },
        reposicion: { bs: null, usd: null },
        impositivo: { bs: null, usd: null },
        realizacion: { bs: null, usd: null },
        venta_rapida: { bs: null, usd: null },
      },
    },
    archivos: [],
    versiones: [{ version: 'v1', fecha: iso(-8), nota: 'Solicitud de tasación enviada', por: RESP.general }],
  },
  {
    id: 20,
    codigo: 'AVA-005',
    tipo: 'avaluo',
    nombre: 'Avalúo · Edificio de planta',
    entidad: 'Banco de ejemplo B',
    emision: iso(-3),
    vence: null,
    base: 'EN_TRAMITE',
    responsable: RESP.conta,
    relacionado: 'Edificio de planta',
    datos: {},
    avaluo: {
      estado: 'EN_PROCESO',
      fechaTasacion: iso(-3),
      fechaInforme: null,
      inmuebleId: 6,
      banco: 'Banco de ejemplo B',
      tipoCambio: null,
      valores: {
        comercial: { bs: null, usd: null },
        reposicion: { bs: null, usd: null },
        impositivo: { bs: null, usd: null },
        realizacion: { bs: null, usd: null },
        venta_rapida: { bs: null, usd: null },
      },
    },
    archivos: [],
    versiones: [{ version: 'v1', fecha: iso(-3), nota: 'Visita del tasador programada', por: RESP.conta }],
  },

  {
    id: 16,
    codigo: 'MAR-001',
    tipo: 'marca',
    nombre: 'Línea semillas',
    subtipo: 'Denominativa',
    entidad: '',
    emision: null,
    vence: null,
    responsable: '',
    relacionado: '',
    datos: {},
    archivos: [{ nombre: 'certificado-linea-semillas.pdf', formato: 'PDF', kb: 920, paginas: 2 }],
    versiones: [],
  },
  {
    id: 17,
    codigo: 'MAR-002',
    tipo: 'marca',
    nombre: 'Logotipo corporativo',
    subtipo: 'Figurativa',
    entidad: '',
    emision: null,
    vence: null,
    responsable: '',
    relacionado: '',
    datos: {},
    archivos: [{ nombre: 'certificado-logotipo.pdf', formato: 'PDF', kb: 870, paginas: 2 }],
    versiones: [],
  },
  {
    id: 18,
    codigo: 'MAR-003',
    tipo: 'marca',
    nombre: 'Etiqueta · Línea premium',
    subtipo: 'Mixta',
    entidad: '',
    emision: null,
    vence: null,
    responsable: '',
    relacionado: '',
    datos: {},
    archivos: [{ nombre: 'certificado-etiqueta-premium.pdf', formato: 'PDF', kb: 760, paginas: 4 }],
    versiones: [],
  },
];

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
export const NOMBRE_AUTOMATICO: TipoDoc[] = ['padron', 'contrato', 'avaluo'];
export const tipoLugarDe = (d: Record<string, string>): string =>
  d.tipo_lugar === 'Otro' ? d.tipo_otro?.trim() || 'Otro' : d.tipo_lugar || '';
export const nombreAuto = (
  tipo: TipoDoc,
  o: { subtipo?: string; inmueble?: string; fechaTasacion?: string | null; lugar?: string },
): string => {
  if (tipo === 'padron') return `Padrón · ${o.subtipo || 'sin tipo de producto'}`;
  if (tipo === 'contrato') return `Alquiler · ${o.lugar?.trim() || 'sin lugar'}`;
  const f = o.fechaTasacion ? new Date(`${o.fechaTasacion}T00:00:00`) : null;
  return `Avalúo · ${o.inmueble || 'sin inmueble'}${f ? ` · ${MESES[f.getMonth()]} ${f.getFullYear()}` : ''}`;
};

export const DOCUMENTOS: DocPatrimonio[] = DOCUMENTOS_BASE.map((d0) => {
  const d = d0.renovaciones
    ? {
        ...d0,
        vence: d0.renovaciones[0].fechaCaducidad,
        archivos: d0.renovaciones.map((r) => r.archivo),
        datos: d0.renovaciones[0].monto ? { ...d0.datos, monto: d0.renovaciones[0].monto } : d0.datos,
      }
    : d0;
  return NOMBRE_AUTOMATICO.includes(d.tipo)
    ? {
        ...d,
        nombre: nombreAuto(d.tipo, {
          subtipo: d.subtipo,
          inmueble: d.tipo === 'avaluo' ? inmuebleDe(d.avaluo?.inmuebleId)?.nombre : undefined,
          lugar: [tipoLugarDe(d.datos), d.datos.ubicacion].filter(Boolean).join(' · '),
          fechaTasacion: d.avaluo?.fechaTasacion,
        }),
      }
    : d;
});

export const ACCESOS: Acceso[] = [
  { docId: 10, quien: RESP.legal, accion: 'Abrió', cuando: 'hace 20 min' },
  { docId: 5, quien: RESP.general, accion: 'Descargó', cuando: 'hace 2 h' },
  { docId: 14, quien: RESP.conta, accion: 'Abrió', cuando: 'hace 5 h' },
  { docId: 18, quien: RESP.legal, accion: 'Subió', cuando: 'ayer' },
  { docId: 13, quien: RESP.general, accion: 'Abrió', cuando: 'ayer' },
  { docId: 9, quien: RESP.legal, accion: 'Editó', cuando: 'hace 3 días' },
  { docId: 5, quien: RESP.legal, accion: 'Abrió', cuando: 'hace 4 días' },
  { docId: 10, quien: RESP.conta, accion: 'Abrió', cuando: 'hace 6 días' },
];

export const diasPara = (vence: string | null): number | null =>
  vence ? Math.round((new Date(`${vence}T00:00:00`).getTime() - hoyMs()) / 86400000) : null;

export const estadoDe = (d: DocPatrimonio): EstadoDoc => {
  if (d.base) return d.base;
  const dias = diasPara(d.vence);
  if (dias === null) return 'VIGENTE';
  if (dias < 0) return 'VENCIDO';
  return dias <= TIPOS[d.tipo].aviso ? 'POR_VENCER' : 'VIGENTE';
};

export const ESTADOS: Record<EstadoDoc, { texto: string; tono: TonoEstado }> = {
  VIGENTE: { texto: 'Vigente', tono: 'ok' },
  POR_VENCER: { texto: 'Por vencer', tono: 'aviso' },
  VENCIDO: { texto: 'Vencido', tono: 'peligro' },
  EN_TRAMITE: { texto: 'En trámite', tono: 'info' },
  ARCHIVADO: { texto: 'Archivado', tono: 'neutro' },
};

export const estadoTexto = (d: DocPatrimonio): string => {
  const e = estadoDe(d);
  if (d.tipo === 'avaluo') return e === 'EN_TRAMITE' ? 'En proceso' : 'Evaluado';
  return ESTADOS[e].texto;
};

export const dineroUsd = (n: number | null | undefined): string =>
  n === null || n === undefined ? '—' : `US$ ${Math.round(n).toLocaleString('es-BO')}`;
export const numeroBo = (n: number | null | undefined): string =>
  n === null || n === undefined ? '—' : Math.round(n).toLocaleString('es-BO');
export const tcTexto = (n: number | null | undefined): string =>
  n === null || n === undefined
    ? '—'
    : n.toLocaleString('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const fechaCorta = (f: string | null): string =>
  f
    ? new Date(`${f}T00:00:00`)
        .toLocaleDateString('es-BO', { day: '2-digit', month: 'short', year: 'numeric' })
        .replace('.', '')
    : '—';

export const textoDias = (dias: number | null): string => {
  if (dias === null) return 'sin vencimiento';
  if (dias === 0) return 'vence hoy';
  if (dias === 1) return 'vence mañana';
  if (dias === -1) return 'venció ayer';
  return dias > 0 ? `en ${dias} días` : `hace ${-dias} días`;
};

export const dinero = (n: number): string => `Bs ${Math.round(n).toLocaleString('es-BO')}`;
export const tamano = (kb: number): string =>
  kb >= 1024 ? `${(kb / 1024).toFixed(1).replace('.', ',')} MB` : `${kb} KB`;
const igual = (a?: string, b?: string) => (a ?? '').trim().toLowerCase() === (b ?? '').trim().toLowerCase();
export const padronDe = (producto: string): DocPatrimonio | undefined =>
  producto.trim() ? DOCUMENTOS.find((d) => d.tipo === 'padron' && igual(d.subtipo, producto)) : undefined;

export const docPorId = (id: number | string | undefined): DocPatrimonio | undefined =>
  DOCUMENTOS.find((d) => String(d.id) === String(id));

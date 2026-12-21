/**
 * Tipos del módulo "Propiedades".
 * Una propiedad es un lugar (tabla `lugar`) de tipo PROPIEDAD. Los equipos nacen de `activo` (maquinaria / vehículo).
 */

// ── Listas de valores únicos (tabla `listas_valores_unicos`: id + nombre) ─────────────────────────────
export type ClaveLista =
  | 'cat_consumible'
  | 'cat_herramienta'
  | 'clase_equipo'
  | 'tipo_deposito'
  | 'unidad_medida'
  | 'unidad_compra'
  | 'uso_lote'
  | 'cultivo'
  | 'labor'
  | 'motivo_ajuste';

export interface ListaValor {
  id: number;
  lista: ClaveLista;
  nombre: string;
  activo: boolean;
  /** Valor que el sistema usa para activar una función (ej. "Combustibles"): no se desactiva ni se renombra */
  sistema: boolean;
}

export interface DefinicionLista {
  clave: ClaveLista;
  titulo: string;
  ayuda: string;
}

export const DEFINICIONES_LISTAS: DefinicionLista[] = [
  { clave: 'cat_consumible', titulo: 'Categorías de consumibles', ayuda: '"Combustibles" activa el control de combustible.' },
  { clave: 'cat_herramienta', titulo: 'Categorías de herramientas', ayuda: 'Para ordenar las herramientas del almacén.' },
  { clave: 'clase_equipo', titulo: 'Clases de equipo', ayuda: 'Tractor, cosechadora, camioneta...' },
  { clave: 'tipo_deposito', titulo: 'Tipos de depósito', ayuda: '"Tanque de combustible" permite cargar equipos.' },
  { clave: 'unidad_medida', titulo: 'Unidades de medida', ayuda: 'Cómo se cuenta cada ítem (litro, kilo, unidad).' },
  { clave: 'unidad_compra', titulo: 'Envases y unidades de compra', ayuda: 'Bidón, saco, tambor... con su contenido en cada ítem.' },
  { clave: 'uso_lote', titulo: 'Usos de lote', ayuda: 'Producción, ensayo, descanso...' },
  { clave: 'cultivo', titulo: 'Cultivos', ayuda: 'Soja, maíz, trigo, pastura... los que se siembran en cada campaña.' },
  { clave: 'labor', titulo: 'Labores frecuentes', ayuda: 'Solo sugerencias al registrar: se puede escribir otra.' },
  { clave: 'motivo_ajuste', titulo: 'Motivos de ajuste', ayuda: 'Merma, rotura, vencimiento...' },
];

export const NOMBRE_COMBUSTIBLES = 'Combustibles';
export const NOMBRE_TANQUE = 'Tanque de combustible';

// ── Base ─────────────────────────────────────────────────────────────────────────────────────────────
export interface Propiedad {
  id: number;
  nombre: string;
  inicial: string;
  /** Personal designado (tabla `lugar_personal`): quien puede trabajar en esta propiedad */
  personalIds: number[];
}

export interface PersonalRef {
  id: number;
  nombre: string;
}

export interface ProveedorRef {
  id: number;
  nombre: string;
  nit: string | null;
}

/** Taller del catálogo de Vehículos (tabla `taller`): se reutiliza para los mantenimientos de equipos */
export interface TallerRef {
  id: number;
  nombre: string;
  direccion: string;
}

export interface ActivoDisponible {
  id: number;
  codigo: string;
  nombre: string;
  tipo: 'MAQUINARIA' | 'VEHICULO';
  marcaModelo: string;
  anio: number | null;
  identificador: string;
}

// ── Inventario ───────────────────────────────────────────────────────────────────────────────────────
export interface Deposito {
  id: number;
  propiedadId: number;
  codigo: string;
  nombre: string;
  tipoId: number;
  responsableId: number | null;
  capacidadL: number | null;
  activo: boolean;
}

export type ClaseItem = 'consumible' | 'herramienta';

/** Datos de envase de un ítem (tabla `item_envase`): solo los ítems que se compran en bidones, sacos, etc. */
export interface Envase {
  unidadCompraId: number;
  contenido: number;
  seguirEnvases: boolean;
}

export interface CompatItem {
  /** Clases de equipo completas (ej. todas las pulverizadoras) */
  claseIds: number[];
  /** Equipos puntuales (vienen de Activos) */
  equipoIds: number[];
}

export interface Item {
  id: number;
  codigo: string;
  nombre: string;
  clase: ClaseItem;
  categoriaId: number;
  unidadId: number;
  stockMinimo: number;
  envase: Envase | null;
  depositoHabitualId: number | null;
  ubicacion: string;
  /** A qué equipos sirve. null = genérico (cualquier equipo). Si no, clases completas y/o equipos puntuales */
  compat: CompatItem | null;
  /** Descripción o código de parte */
  descripcion: string;
  fotoUrl: string | null;
  activo: boolean;
}

export interface LineaMov {
  itemId: number;
  cantidad: number;
}

export interface Entrada {
  id: number;
  numero: string;
  depositoId: number;
  proveedorId: number | null;
  fecha: string;
  nroDocumento: string;
  condicion: 'contado' | 'credito';
  pagada: boolean;
  vence: string | null;
  items: (LineaMov & { costoUnit: number })[];
}

export interface Salida {
  id: number;
  numero: string;
  depositoId: number;
  fecha: string;
  responsableId: number | null;
  equipoId: number | null;
  loteId: number | null;
  labor: string;
  estado: 'emitida' | 'anulada';
  motivoAnulacion: string | null;
  pedidoId: number | null;
  items: (LineaMov & { devuelto: number })[];
}

export interface Traspaso {
  id: number;
  numero: string;
  origenId: number;
  destinoId: number;
  fecha: string;
  nota: string;
  items: LineaMov[];
}

export interface Ajuste {
  id: number;
  depositoId: number;
  itemId: number;
  fecha: string;
  /** Positivo suma, negativo resta */
  cantidad: number;
  motivoId: number;
  nota: string;
  conteoId: number | null;
}

export type TipoIncidente = 'dano' | 'perdida' | 'robo';

/** Algo le pasó a una herramienta: se da de baja del depósito (genera un ajuste) y queda el registro */
export interface IncidenteItem {
  id: number;
  itemId: number;
  depositoId: number;
  fecha: string;
  tipo: TipoIncidente;
  cantidad: number;
  costo: number;
  descripcion: string;
  ajusteId: number;
}

export interface LineaConteo {
  itemId: number;
  sistema: number;
  contado: number | null;
}

export interface Conteo {
  id: number;
  depositoId: number;
  fecha: string;
  estado: 'abierta' | 'cerrada';
  lineas: LineaConteo[];
}

/** Línea de una solicitud: ítem, cantidad y una aclaración opcional */
export interface LineaPedido extends LineaMov {
  detalle?: string;
}

export type EstadoPedido = 'pendiente' | 'aprobada' | 'rechazada' | 'atendida' | 'cancelada';

/** Solicitud de insumos de un encargado (tabla `pedido_insumo`) */
export interface Pedido {
  id: number;
  numero: string;
  propiedadId: number;
  solicitanteId: number;
  /** Día en que se hizo la solicitud */
  fecha: string;
  /** ¿Para cuándo lo necesita? */
  fechaNecesaria: string;
  estado: EstadoPedido;
  labor: string;
  equipoId: number | null;
  loteId: number | null;
  nota: string;
  motivoRechazo: string | null;
  items: LineaPedido[];
}

// ── Equipos (maquinaria y vehículos de campo) ────────────────────────────────────────────────────────
export type EstadoEquipo = 'operativo' | 'mantenimiento' | 'fuera_servicio' | 'baja';

export interface Equipo {
  id: number;
  activoId: number;
  codigo: string;
  nombre: string;
  tipoActivo: 'MAQUINARIA' | 'VEHICULO';
  marcaModelo: string;
  anio: number | null;
  identificador: string;
  propiedadId: number;
  claseId: number | null;
  tipoMedidor: 'horas' | 'km';
  lecturaInicial: number;
  combustibleItemId: number | null;
  /** Litros por hora (horas) o por 100 km (km) */
  consumoRef: number | null;
  responsableId: number | null;
  estado: EstadoEquipo;
  /** Foto de la maquinaria (la imagen de su activo) */
  fotoUrl?: string | null;
}

export interface BitacoraEquipo {
  id: number;
  equipoId: number;
  fecha: string;
  operadorId: number | null;
  origen: string;
  destino: string;
  loteId: number | null;
  labor: string;
  lecturaInicial: number;
  lecturaFinal: number;
  nota: string;
}

export interface PlanTarea {
  id: number;
  equipoId: number;
  nombre: string;
  cadaValor: number | null;
  cadaDias: number | null;
  /** Insumos que usa normalmente esta tarea: se cargan solos al marcarla en un mantenimiento */
  kit: LineaMov[];
  /** Última vez que se hizo, antes de usar el sistema (punto de partida del contador) */
  ultimaFecha: string | null;
  ultimaLectura: number | null;
  activo: boolean;
}

export interface MantenimientoEquipo {
  id: number;
  equipoId: number;
  fecha: string;
  tipo: 'preventivo' | 'correctivo';
  lectura: number;
  /** Taller del catálogo de Vehículos; null = lo hicimos nosotros */
  tallerId: number | null;
  descripcion: string;
  /** Mano de obra o servicio externo, en Bs */
  costoManoObra: number;
  tareaIds: number[];
  /** Insumos del almacén usados (generan una salida al equipo) */
  insumos: LineaMov[];
  salidaId: number | null;
}

export interface CargaCombustible {
  id: number;
  equipoId: number;
  depositoId: number;
  itemId: number;
  fecha: string;
  litros: number;
  lectura: number;
  tanqueLleno: boolean;
  operadorId: number | null;
  loteId: number | null;
  /** Labor que se hacía (siembra, fumigación...): texto libre con sugerencias de la lista Labores */
  labor: string;
}

// ── Campo ────────────────────────────────────────────────────────────────────────────────────────────
export interface Lote {
  id: number;
  propiedadId: number;
  /** Lo escriben ellos (LT-21): es el identificador del lote dentro de la propiedad */
  codigo: string;
  /** Opcional: si no lo ponen, es igual al código */
  nombre: string;
  superficieHa: number;
  usoId: number | null;
  activo: boolean;
  /** Lote madre, si este es un sublote (LT-21-A). Solo un nivel */
  padreId: number | null;
}

/** Cómo se muestra un lote en listas y selectores: el código es su identificador */
export const etiquetaLote = (l: Pick<Lote, 'codigo' | 'nombre'> | null | undefined): string => (!l ? '' : l.nombre && l.nombre !== l.codigo ? `${l.codigo} · ${l.nombre}` : l.codigo);

const porCodigo = (a: Lote, b: Lote) => a.codigo.localeCompare(b.codigo, 'es', { numeric: true });

/** Ordena los lotes: cada lote madre seguido de sus sublotes */
export const ordenarLotes = (ls: Lote[]): Lote[] => {
  const hay = new Set(ls.map((l) => l.id));
  const madres = ls.filter((l) => l.padreId == null || !hay.has(l.padreId)).sort(porCodigo);
  return madres.flatMap((m) => [m, ...ls.filter((h) => h.padreId === m.id).sort(porCodigo)]);
};

/** ¿Está dividido en sublotes? (entonces el cultivo y la superficie sembrada se miran por sublote) */
export const estaDividido = (ls: Lote[], loteId: number): boolean => ls.some((l) => l.padreId === loteId);

export interface Campana {
  id: number;
  nombre: string;
  tipo: 'verano' | 'invierno' | 'otra';
  inicio: string;
  fin: string | null;
  estado: 'abierta' | 'cerrada';
}

export interface LoteCampana {
  id: number;
  loteId: number;
  campanaId: number;
  cultivoId: number;
  siembra: string | null;
  cosecha: string | null;
}

// ── Estado completo (por ahora vive en memoria; luego lo reemplaza la API) ───────────────────────────
export interface EstadoPropiedades {
  /** Persona (de Personal) enlazada al usuario que está viendo la pantalla */
  miPersonalId: number | null;
  propiedadActiva: number | 'todas';
  propiedades: Propiedad[];
  personal: PersonalRef[];
  proveedores: ProveedorRef[];
  talleres: TallerRef[];
  activosDisponibles: ActivoDisponible[];
  listas: ListaValor[];
  depositos: Deposito[];
  items: Item[];
  entradas: Entrada[];
  salidas: Salida[];
  traspasos: Traspaso[];
  ajustes: Ajuste[];
  incidentes: IncidenteItem[];
  conteos: Conteo[];
  pedidos: Pedido[];
  equipos: Equipo[];
  bitacora: BitacoraEquipo[];
  planTareas: PlanTarea[];
  mantenimientos: MantenimientoEquipo[];
  cargas: CargaCombustible[];
  lotes: Lote[];
  campanas: Campana[];
  lotesCampana: LoteCampana[];
}

/** Resultado de una acción: si falla, `error` dice por qué (para mostrarlo en un aviso) */
export interface Resultado {
  ok: boolean;
  error?: string;
  id?: number;
}

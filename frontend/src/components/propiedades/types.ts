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
  sistema: boolean;
}

export interface DefinicionLista {
  clave: ClaveLista;
  titulo: string;
  ayuda: string;
}

export const DEFINICIONES_LISTAS: DefinicionLista[] = [
  {
    clave: 'cat_consumible',
    titulo: 'Categorías de consumibles',
    ayuda: '"Combustibles" activa el control de combustible.',
  },
  {
    clave: 'cat_herramienta',
    titulo: 'Categorías de herramientas',
    ayuda: 'Para ordenar las herramientas del almacén.',
  },
  { clave: 'clase_equipo', titulo: 'Clases de equipo', ayuda: 'Tractor, cosechadora, camioneta...' },
  { clave: 'tipo_deposito', titulo: 'Tipos de depósito', ayuda: '"Tanque de combustible" permite cargar equipos.' },
  { clave: 'unidad_medida', titulo: 'Unidades de medida', ayuda: 'Cómo se cuenta cada ítem (litro, kilo, unidad).' },
  {
    clave: 'unidad_compra',
    titulo: 'Envases y unidades de compra',
    ayuda: 'Bidón, saco, tambor... con su contenido en cada ítem.',
  },
  { clave: 'uso_lote', titulo: 'Usos de lote', ayuda: 'Producción, ensayo, descanso...' },
  { clave: 'cultivo', titulo: 'Cultivos', ayuda: 'Soja, maíz, trigo, pastura... los que se siembran en cada campaña.' },
  { clave: 'labor', titulo: 'Labores frecuentes', ayuda: 'Solo sugerencias al registrar: se puede escribir otra.' },
  { clave: 'motivo_ajuste', titulo: 'Motivos de ajuste', ayuda: 'Merma, rotura, vencimiento...' },
];

export const NOMBRE_COMBUSTIBLES = 'Combustibles';
export const NOMBRE_TANQUE = 'Tanque de combustible';

export interface Propiedad {
  id: number;
  nombre: string;
  inicial: string;
  personalIds: number[];
}

export type TipoPersona = 'jornalero' | 'operador' | 'externo';
export interface Persona {
  id: number;
  tipo: TipoPersona;
  nombre: string;
  ci: string;
  propiedadId: number | null;
  activo: boolean;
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
  nroMotor: string;
}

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

export interface Envase {
  unidadCompraId: number;
  contenido: number;
  seguirEnvases: boolean;
}

export interface CompatItem {
  claseIds: number[];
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
  compat: CompatItem | null;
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
  entregadoA: string;
  personaId: number | null;
  destino: 'equipo' | 'campamento' | null;
  nota: string;
  equipoId: number | null;
  loteId: number | null;
  labor: string;
  estado: 'emitida' | 'anulada';
  motivoAnulacion: string | null;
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
  cantidad: number;
  motivoId: number;
  nota: string;
  conteoId: number | null;
}

export type TipoIncidente = 'dano' | 'perdida' | 'robo';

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
  nroMotor: string;
  propiedadId: number;
  claseId: number | null;
  tipoMedidor: 'horas' | 'km';
  lecturaInicial: number;
  combustibleItemId: number | null;
  consumoRef: number | null;
  responsableId: number | null;
  estado: EstadoEquipo;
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
  tallerId: number | null;
  descripcion: string;
  tareaIds: number[];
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
  labor: string;
}

export interface Lote {
  id: number;
  propiedadId: number;
  codigo: string;
  nombre: string;
  superficieHa: number;
  usoId: number | null;
  activo: boolean;
  padreId: number | null;
}

export const etiquetaLote = (l: Pick<Lote, 'codigo'> | null | undefined): string => (l ? l.codigo : '');

const porCodigo = (a: Lote, b: Lote) => a.codigo.localeCompare(b.codigo, 'es', { numeric: true });

export const ordenarLotes = (ls: Lote[]): Lote[] => {
  const hay = new Set(ls.map((l) => l.id));
  const madres = ls.filter((l) => l.padreId == null || !hay.has(l.padreId)).sort(porCodigo);
  return madres.flatMap((m) => [m, ...ls.filter((h) => h.padreId === m.id).sort(porCodigo)]);
};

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

export type EstadoSolicitud = 'enviada' | 'observada' | 'aprobada' | 'rechazada' | 'ejecutada' | 'cancelada';
export interface EventoSolicitud {
  estado: EstadoSolicitud;
  usuario: string;
  nota: string;
  cuando: string;
}
export interface SolicitudMant {
  id: number;
  numero: string;
  equipoId: number;
  propiedadId: number;
  solicitanteId: number;
  solicitante: string;
  fecha: string;
  tipo: 'preventivo' | 'correctivo';
  urgencia: 'normal' | 'urgente';
  lectura: number;
  descripcion: string;
  tallerId: number | null;
  equipo: string;
  equipoCodigo: string;
  medidor: 'horas' | 'km';
  propiedad: string;
  taller: string;
  tareas: string[];
  montoEstimado: number;
  montoAprobado: number | null;
  estado: EstadoSolicitud;
  revisadoPor: string;
  motivo: string;
  sinAprobacionPrevia: boolean;
  mantenimientoId: number | null;
  tareaIds: number[];
  eventos: EventoSolicitud[];
}
export interface DatosSolicitud {
  equipoId: number;
  tipo: 'preventivo' | 'correctivo';
  urgencia: 'normal' | 'urgente';
  lectura: number;
  descripcion: string;
  tallerId: number | null;
  montoEstimado: number;
  tareaIds: number[];
}

export interface EstadoPropiedades {
  miPersonalId: number | null;
  propiedadActiva: number | 'todas';
  propiedades: Propiedad[];
  personal: PersonalRef[];
  personas: Persona[];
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
  equipos: Equipo[];
  bitacora: BitacoraEquipo[];
  planTareas: PlanTarea[];
  mantenimientos: MantenimientoEquipo[];
  solicitudes: SolicitudMant[];
  cargas: CargaCombustible[];
  lotes: Lote[];
  campanas: Campana[];
  lotesCampana: LoteCampana[];
}

export interface Resultado {
  ok: boolean;
  error?: string;
  id?: number;
}

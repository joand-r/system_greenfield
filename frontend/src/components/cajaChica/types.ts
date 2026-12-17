/** Tipos del módulo Caja chica (coinciden con lo que devuelve /caja-chica, /caja-reposicion y /caja-config) */

export interface Caja {
  id: number;
  nombre: string;
  lugar_id: number;
  lugar: string;
  responsable_id: number;
  responsable: string;
  activa: boolean;
  /** Montos en Bs */
  fondo: number;
  gastado: number;
  repuesto: number;
  pendiente_reponer: number;
  /** fondo + reposiciones − gastos vigentes (puede ser negativo: la persona puso dinero propio) */
  saldo: number;
  /** Solo en /caja-chica/cajas: el usuario puede registrar gastos en esta caja */
  puede_registrar?: boolean;
}

/** Alerta de una caja. ROJO: saldo en contra o gasto mayor al límite. ÁMBAR: saldo bajo, posible activo, compra repetida o habitual */
export type NivelAlerta = 'ROJO' | 'AMBAR';
export type CodigoAlerta = 'SALDO_NEGATIVO' | 'GASTO_MAYOR' | 'SALDO_BAJO' | 'POSIBLE_ACTIVO' | 'REPETIDA_MES' | 'COMPRA_HABITUAL';

export interface GastoEnAlerta {
  id: number;
  fecha: string;
  detalle: string;
  monto: number;
  /** Por qué entra en la alerta (p. ej. "parece: Laptop Dell (ACT-014)") */
  nota?: string;
}

export interface AlertaCaja {
  codigo: CodigoAlerta;
  nivel: NivelAlerta;
  titulo: string;
  detalle: string;
  gastos: GastoEnAlerta[];
}

export interface Aprobador {
  id: number;
  caja_id: number;
  personal_id: number;
  nombre: string;
  cargo: string;
  activo: boolean;
}

export interface CajaConAprobadores extends Caja {
  aprobadores: Aprobador[];
}

export interface TipoGasto {
  id: number;
  nombre: string;
  pide_origen_destino: boolean;
  activo: boolean;
  orden: number;
}

export interface OpcionesCaja {
  tipos_gasto: TipoGasto[];
  /** Un gasto MAYOR a este monto necesita que se anote quién lo aprobó */
  monto_aprobacion: number;
}

export type EstadoGasto = 'VIGENTE' | 'ANULADO';

export interface Gasto {
  id: number;
  caja_id: number;
  /** AAAA-MM-DD */
  fecha: string;
  tipo_gasto_id: number;
  tipo_gasto: string;
  origen: string | null;
  destino: string | null;
  detalle: string;
  monto: number;
  estado: EstadoGasto;
  /** null = todavía no fue repuesto; con valor = gasto cerrado */
  reposicion_id: number | null;
  /** Gasto que pasa el fondo de la caja (y los siguientes): es el único que queda "por reponer" */
  sobre_fondo?: boolean;
  registrado_por: number;
  registrado_por_nombre: string;
  created_at: string;
  motivo_anulacion: string | null;
  factura_numero: string | null;
  recibo_numero: string | null;
  /** El recibo lo genera la empresa (no lo dio el proveedor) */
  recibo_generado: boolean;
  /** Lo escrito en "Por concepto de" del recibo generado */
  recibo_concepto: string | null;
  /** Forma de pago del recibo generado (efectivo / cheque / banco, combinables) */
  recibo_pago: ReciboPago | null;
  aprobado_por: string | null;
}

export interface CrearGasto {
  caja_id: number;
  fecha: string;
  tipo_gasto_id: number;
  origen?: string;
  destino?: string;
  detalle: string;
  monto: number;
  tipo_constancia: 'FACTURA' | 'RECIBO';
  factura_numero?: string;
  recibo_numero?: string;
  /** Solo con recibo generado: lo que va en "Por concepto de" */
  recibo_concepto?: string;
  /** Solo con recibo generado: forma de pago (si se llena, debe sumar el monto) */
  pago_efectivo?: number;
  pago_cheque?: number;
  pago_cheque_nro?: string;
  pago_banco?: number;
  pago_banco_nombre?: string;
  aprobador_id?: number;
}

export interface ReciboPago {
  efectivo: number;
  cheque: number;
  cheque_nro: string;
  banco: number;
  banco_nombre: string;
}

/** Rendición mensual de una caja (formulario FOR-CON-01), tal como la arma el servidor */
export interface RendicionGasto {
  id: number;
  fecha: string;
  item: string;
  /** "Ruta: origen - destino" (solo transporte y logística) */
  descripcion: string;
  documento: 'Factura' | 'Recibo';
  nro_documento: string;
  tipo_gasto: string;
  valor: number;
  aprobado_por: string | null;
  /** MAYOR al límite de aprobación: va en rojo */
  mayor_al_limite: boolean;
  repuesto: boolean;
}

export interface Rendicion {
  caja: { id: number; nombre: string; lugar: string; responsable: string; fondo: number };
  /** AAAA-MM */
  mes: string;
  desde: string;
  hasta: string;
  /** Total Caja Chica + reposición del mes */
  fondo_asignado: number;
  reposicion: number;
  fecha_reposicion: string | null;
  saldo_anterior: number;
  /** Fondo fijo de la caja */
  total_caja: number;
  gastos: RendicionGasto[];
  total_gastos: number;
  saldo_mes: number;
  reposicion_de_gastos: number;
  limite: number;
  alerta: { saldo: 'VERDE' | 'ROJO' | null; gastos_mayores: number; monto_mayores: number };
  firmas: { elaborado_por: string; revisado_por: string; aprobado_por: string };
  formulario: { codigo: string; revision: string; emision: string };
  generado_por: string;
  generado_el: string;
}

export interface Reposicion {
  id: number;
  caja_id: number;
  periodo: string;
  fecha: string;
  monto: number;
  nota: string | null;
  registrado_por_nombre: string;
  gastos: number;
  gastado: number;
}

export interface ResultadoReposicion {
  id: number;
  caja_id: number;
  periodo: string;
  monto: number;
  gastos_cerrados: number;
  saldo: number;
}

export interface OpcionesConfig {
  lugares: { id: number; nombre: string }[];
  personal: { id: number; nombre: string; cargo: string }[];
}

/** Semáforo del mes de una caja: ROJO / ÁMBAR según sus alertas; VERDE si sobra saldo y no hay alertas */
export interface CajaSemaforo {
  caja_id: number;
  caja: string;
  lugar: string;
  responsable: string;
  fondo: number;
  gastado: number;
  saldo_mes: number;
  alertas: AlertaCaja[];
  estado: 'ROJO' | 'AMBAR' | 'VERDE' | 'NEUTRO';
}

export interface Alertas {
  mes: string;
  /** Gasto MAYOR a este monto se marca en rojo */
  limite: number;
  /** Saldo menor a este monto avisa en ámbar */
  saldo_minimo: number;
  rojas: number;
  ambar: number;
  semaforo: CajaSemaforo[];
}

/** Inicio de Caja chica (GET /caja-chica/dashboard): cifras del mes y de los últimos meses de las cajas que ves */
export interface DashMes {
  /** AAAA-MM */
  mes: string;
  gastado: number;
  cantidad: number;
  repuesto: number;
}
export interface DashCaja {
  id: number;
  nombre: string;
  lugar: string;
  responsable: string;
  fondo: number;
  saldo: number;
  por_reponer: number;
  gastado_mes: number;
  gastado_anterior: number;
  estado: 'ROJO' | 'AMBAR' | 'VERDE' | 'NEUTRO';
  alertas_rojas: number;
  alertas_ambar: number;
}
export interface DashGasto {
  id: number;
  fecha: string;
  caja_id: number;
  caja: string;
  tipo: string;
  detalle: string;
  monto: number;
}
export interface Dashboard {
  mes: string;
  meses: DashMes[];
  cajas: DashCaja[];
  por_tipo: { tipo: string; monto: number; cantidad: number }[];
  mayores: DashGasto[];
  /** Gasto de cada día del mes en curso, del día 1 a hoy */
  diario: number[];
  totales: {
    gastado_mes: number;
    gastado_anterior: number;
    cantidad_mes: number;
    cantidad_anterior: number;
    repuesto_mes: number;
    anulados_mes: number;
    saldo: number;
    fondo: number;
    por_reponer: number;
  };
  limite: number;
  saldo_minimo: number;
  /** El usuario tiene el permiso Alertas: solo entonces vienen las alertas rojas y ámbar */
  ve_alertas: boolean;
  rojas: number;
  ambar: number;
}

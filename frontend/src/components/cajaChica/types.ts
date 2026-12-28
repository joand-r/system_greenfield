export interface Caja {
  id: number;
  nombre: string;
  lugar_id: number;
  lugar: string;
  responsable_id: number;
  responsable: string;
  activa: boolean;
  fondo: number;
  gastado: number;
  repuesto: number;
  pendiente_reponer: number;
  saldo: number;
  puede_registrar?: boolean;
}

export type NivelAlerta = 'ROJO' | 'AMBAR';
export type CodigoAlerta =
  'SALDO_NEGATIVO' | 'GASTO_MAYOR' | 'SALDO_BAJO' | 'POSIBLE_ACTIVO' | 'REPETIDA_MES' | 'COMPRA_HABITUAL';

export interface GastoEnAlerta {
  id: number;
  fecha: string;
  detalle: string;
  monto: number;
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
  monto_aprobacion: number;
}

export type EstadoGasto = 'VIGENTE' | 'ANULADO';

export interface Gasto {
  id: number;
  caja_id: number;
  fecha: string;
  tipo_gasto_id: number;
  tipo_gasto: string;
  origen: string | null;
  destino: string | null;
  detalle: string;
  monto: number;
  estado: EstadoGasto;
  reposicion_id: number | null;
  sobre_fondo?: boolean;
  registrado_por: number;
  registrado_por_nombre: string;
  created_at: string;
  motivo_anulacion: string | null;
  factura_numero: string | null;
  recibo_numero: string | null;
  recibo_generado: boolean;
  recibo_concepto: string | null;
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
  recibo_concepto?: string;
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

export interface RendicionGasto {
  id: number;
  fecha: string;
  item: string;
  descripcion: string;
  documento: 'Factura' | 'Recibo';
  nro_documento: string;
  tipo_gasto: string;
  valor: number;
  aprobado_por: string | null;
  mayor_al_limite: boolean;
  repuesto: boolean;
}

export interface Rendicion {
  caja: { id: number; nombre: string; lugar: string; responsable: string; fondo: number };
  mes: string;
  desde: string;
  hasta: string;
  fondo_asignado: number;
  reposicion: number;
  fecha_reposicion: string | null;
  saldo_anterior: number;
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
  limite: number;
  saldo_minimo: number;
  rojas: number;
  ambar: number;
  semaforo: CajaSemaforo[];
}

export interface DashMes {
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
  ve_alertas: boolean;
  rojas: number;
  ambar: number;
}

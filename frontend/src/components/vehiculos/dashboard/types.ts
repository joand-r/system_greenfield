export interface KpisVehiculos {
  gasto_total: number;
  gasto_anterior: number;
  /** % contra el período anterior (null si antes no hubo gasto) */
  variacion_gasto: number | null;
  ingresos: number;
  ingresos_anterior: number;
  gasto_promedio: number;
  dias_promedio_taller: number;
  en_taller_ahora: number;
  /** Mantenimientos terminados sin monto de factura (no suman al gasto) */
  sin_factura: number;
  por_validar: number;
}

export interface PorMes { mes: string; gasto: number; ingresos: number }
export interface PorVehiculo {
  activo_id: number;
  placa: string | null;
  vehiculo: string;
  gasto: number;
  ingresos: number;
  dias_taller: number;
  /** Días promedio entre un ingreso y el siguiente (null con menos de 2 ingresos) */
  dias_entre_ingresos: number | null;
}
export interface PorTaller { taller: string; gasto: number; ingresos: number }
export interface AlertaDashboard {
  activo_id: number;
  placa: string | null;
  vehiculo: string;
  tipo: 'KILOMETRAJE' | 'SERVICIO_REPETIDO';
  titulo: string;
  detalle: string;
}

export interface DashboardVehiculos {
  periodo: { desde: string; hasta: string; anterior: { desde: string; hasta: string } };
  kpis: KpisVehiculos;
  por_mes: PorMes[];
  por_vehiculo: PorVehiculo[];
  por_taller: PorTaller[];
  flota: { situacion: string; cantidad: number }[];
  alertas: AlertaDashboard[];
  vehiculos: { id: number; placa: string | null; nombre: string }[];
}

export interface FiltroDashboard {
  desde: string;
  hasta: string;
  activo_id?: number;
}

import api from '../http/api';
import { MODO_DEMO } from '../../config';
import { dato } from '../http/dato';

export type EstadoAlertaMantenimiento = 'VENCIDO' | 'PROXIMO';

export interface AlertaMantenimiento {
  activo_id: number;
  placa: string | null;
  nombre: string;
  modelo: string | null;
  situacion: string;
  comercial_actual: string | null;
  servicio: string;
  cada_km: number;
  km_base: number;
  km_actual: number;
  km_recorridos: number;
  km_faltan: number;
  fecha_base: string | null;
  estado: EstadoAlertaMantenimiento;
}

export interface AlertasMantenimiento {
  fraccionProximo: number;
  items: AlertaMantenimiento[];
}

const demo = (): AlertasMantenimiento => ({
  fraccionProximo: 0.85,
  items: [
    {
      activo_id: 1,
      placa: '1111AAA',
      nombre: 'Camioneta de ejemplo 1',
      modelo: 'Hilux',
      situacion: 'ASIGNADO',
      comercial_actual: 'Persona de ejemplo',
      servicio: 'Cambio de aceite',
      cada_km: 8000,
      km_base: 10000,
      km_actual: 18500,
      km_recorridos: 8500,
      km_faltan: -500,
      fecha_base: '2026-06-01',
      estado: 'VENCIDO',
    },
    {
      activo_id: 2,
      placa: '2222BBB',
      nombre: 'Camioneta de ejemplo 2',
      modelo: 'Ranger',
      situacion: 'DISPONIBLE',
      comercial_actual: null,
      servicio: 'Cambio de aceite',
      cada_km: 8000,
      km_base: 10000,
      km_actual: 16900,
      km_recorridos: 6900,
      km_faltan: 1100,
      fecha_base: '2026-06-01',
      estado: 'PROXIMO',
    },
  ],
});

export const alertasMantenimientoService = {
  obtener: async (): Promise<AlertasMantenimiento> =>
    MODO_DEMO ? demo() : dato(await api.get('/control-vehicular/mantenimiento-proximo')),
};

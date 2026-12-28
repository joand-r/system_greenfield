import api from '../http/api';
import { MODO_DEMO } from '../../config';
import { dato } from '../http/dato';

export type SituacionKm = 'AL_DIA' | 'DESACTUALIZADA' | 'SIN_LECTURAS';
export type EstadoLectura = 'VALIDA' | 'REVISAR' | 'DESCARTADA';
export type MotivoRevision = 'SIN_PLACA' | 'PLACA_DESCONOCIDA' | 'KM_INVALIDO' | 'KM_BAJA' | 'KM_SALTO';
export type AccionRevision = 'APROBAR' | 'DESCARTAR' | 'RESTAURAR';

export interface VehiculoKm {
  id: number;
  placa: string;
  nombre: string;
  modelo: string | null;
  situacion: string;
  asignadoA: string | null;
  kmActual: number | null;
  fechaUltima: string | null;
  diasSinLectura: number | null;
  estadoKm: SituacionKm;
  responsableUltimo: string | null;
  pendientes: number;
  kmControl: number | null;
}

export interface Sincronizacion {
  iniciadaEn: string;
  terminadaEn: string;
  origen: 'MANUAL' | 'AUTO';
  leidas: number | null;
  nuevas: number | null;
  error: string | null;
}

export interface ResumenKilometraje {
  configurada: boolean;
  diasAlDia: number;
  ultimaSincronizacion: Sincronizacion | null;
  totales: { alDia: number; desactualizadas: number; sinLecturas: number; porRevisar: number };
  vehiculos: VehiculoKm[];
}

export interface LecturaPorRevisar {
  id: number;
  fuenteId: string;
  placa: string | null;
  km: number | null;
  fecha: string;
  responsable: string | null;
  motivo: MotivoRevision;
  activoId: number | null;
  vehiculo: string | null;
}

export interface LecturaVehiculo {
  id: number;
  fuenteId: string;
  placa: string | null;
  km: number | null;
  fecha: string;
  responsable: string | null;
  estado: EstadoLectura;
  motivo: MotivoRevision | null;
  revision: 'APROBADA' | 'DESCARTADA' | null;
}

const demoResumen = (): ResumenKilometraje => ({
  configurada: true,
  diasAlDia: 7,
  ultimaSincronizacion: {
    iniciadaEn: new Date().toISOString(),
    terminadaEn: new Date().toISOString(),
    origen: 'AUTO',
    leidas: 120,
    nuevas: 4,
    error: null,
  },
  totales: { alDia: 1, desactualizadas: 1, sinLecturas: 1, porRevisar: 2 },
  vehiculos: [
    {
      id: 1,
      placa: '1111AAA',
      nombre: 'Camioneta de ejemplo 1',
      modelo: 'Hilux',
      situacion: 'ASIGNADO',
      asignadoA: 'Persona de ejemplo',
      kmActual: 45210,
      fechaUltima: new Date().toISOString().slice(0, 10),
      diasSinLectura: 0,
      estadoKm: 'AL_DIA',
      responsableUltimo: 'Persona de ejemplo',
      pendientes: 1,
      kmControl: 44800,
    },
    {
      id: 2,
      placa: '2222BBB',
      nombre: 'Camioneta de ejemplo 2',
      modelo: 'Ranger',
      situacion: 'DISPONIBLE',
      asignadoA: null,
      kmActual: 98300,
      fechaUltima: '2026-12-01',
      diasSinLectura: 27,
      estadoKm: 'DESACTUALIZADA',
      responsableUltimo: 'Otra persona',
      pendientes: 0,
      kmControl: null,
    },
    {
      id: 3,
      placa: '3333CCC',
      nombre: 'Camioneta de ejemplo 3',
      modelo: 'L200',
      situacion: 'DISPONIBLE',
      asignadoA: null,
      kmActual: null,
      fechaUltima: null,
      diasSinLectura: null,
      estadoKm: 'SIN_LECTURAS',
      responsableUltimo: null,
      pendientes: 0,
      kmControl: null,
    },
  ],
});

export const kilometrajeService = {
  resumen: async (): Promise<ResumenKilometraje> =>
    MODO_DEMO ? demoResumen() : dato(await api.get('/control-vehicular/kilometraje')),

  porRevisar: async (): Promise<LecturaPorRevisar[]> =>
    MODO_DEMO ? [] : dato(await api.get('/control-vehicular/kilometraje/por-revisar')),

  historial: async (activoId: number): Promise<LecturaVehiculo[]> =>
    MODO_DEMO ? [] : dato(await api.get(`/control-vehicular/kilometraje/vehiculos/${activoId}/lecturas`)),

  sincronizar: async (): Promise<{ leidas: number; nuevas: number }> =>
    MODO_DEMO ? { leidas: 0, nuevas: 0 } : dato(await api.post('/control-vehicular/kilometraje/sincronizar', {})),

  revisar: async (id: number, accion: AccionRevision): Promise<void> => {
    if (!MODO_DEMO) await api.put(`/control-vehicular/kilometraje/lecturas/${id}/revision`, { accion });
  },
};

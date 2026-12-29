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
  fuenteKm: string | null;
}

export interface Sincronizacion {
  iniciadaEn: string;
  terminadaEn: string;
  origen: 'MANUAL' | 'AUTO';
  leidas: number | null;
  nuevas: number | null;
  error: string | null;
}

export interface DiagnosticoHoja {
  filasEnHoja: number;
  ultimaFilaConDatos: number;
  conKm: number;
  leidas: number;
  sinId: number;
  idRepetido: number;
  sinFecha: number;
  filasSinFecha: number[];
  ejemplosFecha: string[];
  ultimaFilaLeida: number | null;
  eliminadas: number;
  eliminacionOmitida: number;
}

export interface ResumenKilometraje {
  configurada: boolean;
  diasAlDia: number;
  ultimaSincronizacion: Sincronizacion | null;
  diagnosticoHoja: DiagnosticoHoja | null;
  totales: { asignadas: number; alDia: number; desactualizadas: number; porRevisar: number };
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
  kmAnterior: number | null;
  fechaAnterior: string | null;
  kmSiguiente: number | null;
  fechaSiguiente: string | null;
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
  recorridos: number | null;
}

export interface HistorialVehiculo {
  vehiculo: VehiculoKm;
  lecturas: LecturaVehiculo[];
}

export interface CargaCombustible {
  id: number;
  activoId: number;
  placa: string;
  vehiculo: string;
  fecha: string;
  km: number | null;
  responsable: string | null;
  estado: 'VALIDA' | 'REVISAR';
  recorridos: number | null;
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
  diagnosticoHoja: {
    filasEnHoja: 5000,
    ultimaFilaConDatos: 5001,
    conKm: 120,
    leidas: 118,
    sinId: 0,
    idRepetido: 0,
    sinFecha: 2,
    filasSinFecha: [4021, 4033],
    ejemplosFecha: ['sin fecha', '(vacía)'],
    ultimaFilaLeida: 4990,
    eliminadas: 0,
    eliminacionOmitida: 0,
  },
  totales: { asignadas: 3, alDia: 1, desactualizadas: 2, porRevisar: 2 },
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
      fuenteKm: 'COMBUSTIBLE',
    },
    {
      id: 2,
      placa: '2222BBB',
      nombre: 'Camioneta de ejemplo 2',
      modelo: 'Ranger',
      situacion: 'ASIGNADO',
      asignadoA: 'Otra persona de ejemplo',
      kmActual: 98300,
      fechaUltima: '2026-12-01',
      diasSinLectura: 27,
      estadoKm: 'DESACTUALIZADA',
      responsableUltimo: 'Otra persona',
      pendientes: 0,
      fuenteKm: null,
    },
    {
      id: 3,
      placa: '3333CCC',
      nombre: 'Camioneta de ejemplo 3',
      modelo: 'L200',
      situacion: 'ASIGNADO',
      asignadoA: 'Tercera persona de ejemplo',
      kmActual: null,
      fechaUltima: null,
      diasSinLectura: null,
      estadoKm: 'SIN_LECTURAS',
      responsableUltimo: null,
      pendientes: 0,
      fuenteKm: null,
    },
  ],
});

const demoCargas = (): CargaCombustible[] =>
  demoResumen().vehiculos.flatMap((v) =>
    demoHistorial(v.id).lecturas.map((l) => ({
      id: v.id * 100 + l.id,
      activoId: v.id,
      placa: v.placa,
      vehiculo: v.nombre,
      fecha: l.fecha,
      km: l.km,
      responsable: l.responsable,
      estado: 'VALIDA' as const,
      recorridos: l.recorridos,
    })),
  );

const demoHistorial = (activoId: number): HistorialVehiculo => {
  const vehiculo = demoResumen().vehiculos.find((v) => v.id === activoId) ?? demoResumen().vehiculos[0];
  const base = vehiculo.kmActual ?? 0;
  const dia = (atras: number) => new Date(Date.now() - atras * 86400000).toISOString().slice(0, 10);
  return {
    vehiculo,
    lecturas: base
      ? [0, 6, 13, 20].map((atras, i) => ({
          id: i + 1,
          fuenteId: `demo-${i}`,
          placa: vehiculo.placa,
          km: base - i * 420,
          fecha: dia(atras),
          responsable: 'Persona de ejemplo',
          estado: 'VALIDA' as const,
          motivo: null,
          revision: null,
          recorridos: i < 3 ? 420 : null,
        }))
      : [],
  };
};

export const kilometrajeService = {
  resumen: async (): Promise<ResumenKilometraje> =>
    MODO_DEMO ? demoResumen() : dato(await api.get('/control-vehicular/kilometraje')),

  porRevisar: async (): Promise<LecturaPorRevisar[]> =>
    MODO_DEMO ? [] : dato(await api.get('/control-vehicular/kilometraje/por-revisar')),

  historial: async (activoId: number): Promise<HistorialVehiculo> =>
    MODO_DEMO
      ? demoHistorial(activoId)
      : dato(await api.get(`/control-vehicular/kilometraje/vehiculos/${activoId}/lecturas`)),

  cargas: async (desde: string, hasta: string): Promise<CargaCombustible[]> =>
    MODO_DEMO
      ? demoCargas().filter((c) => c.fecha >= desde && c.fecha <= hasta)
      : dato(await api.get('/control-vehicular/kilometraje/cargas', { params: { desde, hasta } })),

  sincronizar: async (): Promise<{ leidas: number; nuevas: number; eliminadas: number }> =>
    MODO_DEMO
      ? { leidas: 0, nuevas: 0, eliminadas: 0 }
      : dato(await api.post('/control-vehicular/kilometraje/sincronizar', {})),

  revisar: async (id: number, accion: AccionRevision): Promise<void> => {
    if (!MODO_DEMO) await api.put(`/control-vehicular/kilometraje/lecturas/${id}/revision`, { accion });
  },
};

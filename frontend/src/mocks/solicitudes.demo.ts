import type {
  CrearSolicitud,
  EstadoSolicitud,
  ReservarSolicitud,
  SolicitudMantenimiento,
} from '../components/vehiculos/solicitudes/types';

const copiar = <T>(x: T): T => JSON.parse(JSON.stringify(x));
const espera = <T>(valor: T, ms = 400): Promise<T> => new Promise((r) => setTimeout(() => r(copiar(valor)), ms));
const fallar = (mensaje: string): Promise<never> =>
  new Promise((_, rej) => setTimeout(() => rej(new Error(mensaje)), 400));

export const COMERCIAL_DEMO = { id: 1, nombre: 'Carlos Rojas', vehiculoId: 1 };

const INICIAL: SolicitudMantenimiento[] = [
  {
    id: 1,
    codigo: 'SM-00001',
    estado: 'COMPLETADA',
    activo_id: 1,
    placa: '2845-KLM',
    vehiculo: 'Toyota Hilux 4x4',
    modelo: 'Hilux 4x4',
    comercial_id: 1,
    comercial: 'Carlos Rojas',
    kilometraje: 40100,
    es_rutinario: true,
    es_reparacion: false,
    taller_id: 2,
    taller: 'Toyosa Servicio',
    taller_direccion: 'Av. Banzer Km 4, Santa Cruz',
    observaciones: 'Cambio de aceite y filtros.',
    fecha_agenda: '2026-10-15',
    hora_agenda_inicio: '16:20',
    hora_agenda_fin: '17:00',
    actividad_id: 5,
    created_at: '2026-10-10T09:00:00',
    detalles: [{ id: 1, tipo_mantenimiento_id: 2, nombre: 'Cambio de aceite', nota: null }],
  },
  {
    id: 2,
    codigo: 'SM-00002',
    estado: 'PENDIENTE',
    activo_id: 2,
    placa: '1987-BCD',
    vehiculo: 'Nissan Frontier',
    modelo: 'Frontier',
    comercial_id: 3,
    comercial: 'Luis Mendoza',
    kilometraje: 63810,
    es_rutinario: true,
    es_reparacion: true,
    taller_id: 1,
    taller: 'Taller Mecánico Central',
    taller_direccion: 'Av. Cristo Redentor #1450, Santa Cruz',
    observaciones: 'Ruido al frenar\nRevisar ventilador del radiador\nAlineado y balanceo',
    created_at: '2026-11-18T16:40:00',
    detalles: [
      { id: 21, tipo_mantenimiento_id: 3, nombre: 'Frenos', nota: 'Pastillas delanteras' },
      { id: 22, tipo_mantenimiento_id: 2, nombre: 'Cambio de aceite', nota: null },
      { id: 23, tipo_mantenimiento_id: 4, nombre: 'Llantas', nota: 'Alineado y balanceo' },
    ],
  },
  {
    id: 3,
    codigo: 'SM-00003',
    estado: 'FIRMADA',
    activo_id: 3,
    placa: '3320-XYZ',
    vehiculo: 'Mitsubishi L200',
    modelo: 'L200',
    comercial_id: 2,
    comercial: 'Ana Pérez',
    kilometraje: 88400,
    es_rutinario: false,
    es_reparacion: true,
    taller_id: 3,
    taller: 'Frenos y Suspensión Oriente',
    taller_direccion: 'Calle Libertad #320, Santa Cruz',
    observaciones: 'Suspensión trasera golpea en baches.',
    created_at: '2026-11-17T10:15:00',
    firmada_at: '2026-11-18T09:30:00',
    detalles: [{ id: 31, tipo_mantenimiento_id: 6, nombre: 'Correctivo', nota: 'Suspensión trasera' }],
  },
  {
    id: 4,
    codigo: 'SM-00004',
    estado: 'RESERVADA',
    activo_id: 4,
    placa: '4410-PRT',
    vehiculo: 'Toyota Land Cruiser',
    modelo: 'Land Cruiser',
    comercial_id: 4,
    comercial: 'María Salvatierra',
    kilometraje: 12980,
    es_rutinario: true,
    es_reparacion: false,
    taller_id: 2,
    taller: 'Toyosa Servicio',
    taller_direccion: 'Av. Banzer Km 4, Santa Cruz',
    observaciones: 'Mantenimiento de los 13.000 km.',
    created_at: '2026-11-14T08:50:00',
    firmada_at: '2026-11-15T11:00:00',
    reservada_at: '2026-11-16T09:00:00',
    fecha_agenda: '2026-11-24',
    hora_agenda_inicio: '07:30',
    hora_agenda_fin: '08:00',
    detalles: [
      { id: 41, tipo_mantenimiento_id: 1, nombre: 'Preventivo', nota: null },
      { id: 42, tipo_mantenimiento_id: 2, nombre: 'Cambio de aceite', nota: 'Aceite sintético' },
    ],
  },
  {
    id: 5,
    codigo: 'SM-00005',
    estado: 'RECHAZADA',
    activo_id: 5,
    placa: '752-MTO',
    vehiculo: 'Honda XR 150',
    modelo: 'XR 150',
    comercial_id: 5,
    comercial: 'Jorge Vargas',
    kilometraje: 9100,
    es_rutinario: true,
    es_reparacion: false,
    taller_id: 1,
    taller: 'Taller Mecánico Central',
    taller_direccion: 'Av. Cristo Redentor #1450, Santa Cruz',
    observaciones: 'Cambio de cadena.',
    created_at: '2026-11-05T15:20:00',
    motivo_rechazo: 'Ya tiene un mantenimiento programado la próxima semana; se evaluará después.',
    detalles: [{ id: 51, tipo_mantenimiento_id: 1, nombre: 'Preventivo', nota: 'Cambio de cadena' }],
  },
  {
    id: 6,
    codigo: 'SM-00006',
    estado: 'CANCELADA',
    activo_id: 1,
    placa: '2845-KLM',
    vehiculo: 'Toyota Hilux 4x4',
    modelo: 'Hilux 4x4',
    comercial_id: 1,
    comercial: 'Carlos Rojas',
    kilometraje: 41250,
    es_rutinario: false,
    es_reparacion: true,
    taller_id: 2,
    taller: 'Toyosa Servicio',
    taller_direccion: 'Av. Banzer Km 4, Santa Cruz',
    observaciones: 'Lo canceló: el problema se solucionó.',
    created_at: '2026-11-08T12:00:00',
    detalles: [{ id: 61, tipo_mantenimiento_id: 5, nombre: 'Batería', nota: null }],
  },
  {
    id: 7,
    codigo: 'SM-00007',
    estado: 'PENDIENTE',
    activo_id: 6,
    placa: '5120-ABC',
    vehiculo: 'Toyota Hilux SR',
    modelo: 'Hilux SR',
    comercial_id: 6,
    comercial: 'Angel Suarez',
    kilometraje: 52300,
    es_rutinario: true,
    es_reparacion: true,
    taller_id: 3,
    taller: 'Frenos y Suspensión Oriente',
    taller_direccion: 'Calle Libertad #320, Santa Cruz',
    observaciones: 'Los frenos siguen sonando\nToca el cambio de aceite',
    created_at: '2026-11-19T08:10:00',
    detalles: [
      { id: 71, tipo_mantenimiento_id: 3, nombre: 'Frenos', nota: 'Vuelve el ruido al frenar' },
      { id: 72, tipo_mantenimiento_id: 2, nombre: 'Cambio de aceite', nota: null },
    ],
  },
  {
    id: 8,
    codigo: 'SM-00008',
    estado: 'COMPLETADA',
    activo_id: 8,
    placa: '7345-GHI',
    vehiculo: 'Toyota Hilux Doble Cabina',
    modelo: 'Hilux DC',
    comercial_id: 8,
    comercial: 'Roberto Claure',
    kilometraje: 97650,
    es_rutinario: true,
    es_reparacion: true,
    taller_id: 1,
    taller: 'Taller Mecánico Central',
    taller_direccion: 'Av. Cristo Redentor #1450, Santa Cruz',
    observaciones: 'Cambio de aceite y revisar pérdida de aceite.',
    created_at: '2026-11-16T09:30:00',
    firmada_at: '2026-11-16T15:00:00',
    reservada_at: '2026-11-17T09:00:00',
    fecha_agenda: '2026-11-18',
    hora_agenda_inicio: '08:30',
    hora_agenda_fin: '09:00',
    actividad_id: 22,
    detalles: [
      { id: 81, tipo_mantenimiento_id: 2, nombre: 'Cambio de aceite', nota: null },
      { id: 82, tipo_mantenimiento_id: 6, nombre: 'Correctivo', nota: 'Pérdida de aceite' },
    ],
  },
  {
    id: 9,
    codigo: 'SM-00009',
    estado: 'COMPLETADA',
    activo_id: 6,
    placa: '5120-ABC',
    vehiculo: 'Toyota Hilux SR',
    modelo: 'Hilux SR',
    comercial_id: 6,
    comercial: 'Angel Suarez',
    kilometraje: 49800,
    es_rutinario: false,
    es_reparacion: true,
    taller_id: 3,
    taller: 'Frenos y Suspensión Oriente',
    taller_direccion: 'Calle Libertad #320, Santa Cruz',
    observaciones: 'Ruido al frenar.',
    created_at: '2026-09-28T10:00:00',
    firmada_at: '2026-09-29T09:00:00',
    reservada_at: '2026-09-29T14:00:00',
    fecha_agenda: '2026-10-02',
    hora_agenda_inicio: '09:00',
    hora_agenda_fin: '09:30',
    actividad_id: 15,
    detalles: [{ id: 91, tipo_mantenimiento_id: 3, nombre: 'Frenos', nota: 'Pastillas delanteras' }],
  },
  {
    id: 10,
    codigo: 'SM-00010',
    estado: 'RECHAZADA',
    activo_id: 7,
    placa: '6234-DEF',
    vehiculo: 'Ford Ranger XLT',
    modelo: 'Ranger XLT',
    comercial_id: 7,
    comercial: 'Daniela Suárez',
    kilometraje: 31400,
    es_rutinario: false,
    es_reparacion: true,
    taller_id: 1,
    taller: 'Taller Mecánico Central',
    taller_direccion: 'Av. Cristo Redentor #1450, Santa Cruz',
    observaciones: 'Un ruido leve en la caja de cambios.',
    created_at: '2026-11-11T11:00:00',
    motivo_rechazo: 'Se revisará en el próximo preventivo; por ahora no justifica el ingreso.',
    detalles: [{ id: 101, tipo_mantenimiento_id: 6, nombre: 'Correctivo', nota: 'Ruido en la caja de cambios' }],
  },
  {
    id: 11,
    codigo: 'SM-00011',
    estado: 'RESERVADA',
    activo_id: 10,
    placa: '9567-MNO',
    vehiculo: 'Yamaha YBR 125',
    modelo: 'YBR 125',
    comercial_id: 5,
    comercial: 'Jorge Vargas',
    kilometraje: 15200,
    es_rutinario: true,
    es_reparacion: false,
    taller_id: 1,
    taller: 'Taller Mecánico Central',
    taller_direccion: 'Av. Cristo Redentor #1450, Santa Cruz',
    observaciones: 'Mantenimiento de los 15.000 km.',
    created_at: '2026-11-17T14:20:00',
    firmada_at: '2026-11-18T09:40:00',
    reservada_at: '2026-11-18T16:00:00',
    fecha_agenda: '2026-11-25',
    hora_agenda_inicio: '07:30',
    hora_agenda_fin: '08:00',
    detalles: [
      { id: 111, tipo_mantenimiento_id: 1, nombre: 'Preventivo', nota: null },
      { id: 112, tipo_mantenimiento_id: 2, nombre: 'Cambio de aceite', nota: null },
    ],
  },
  {
    id: 12,
    codigo: 'SM-00012',
    estado: 'CANCELADA',
    activo_id: 7,
    placa: '6234-DEF',
    vehiculo: 'Ford Ranger XLT',
    modelo: 'Ranger XLT',
    comercial_id: 7,
    comercial: 'Daniela Suárez',
    kilometraje: 30100,
    es_rutinario: true,
    es_reparacion: false,
    taller_id: 2,
    taller: 'Toyosa Servicio',
    taller_direccion: 'Av. Banzer Km 4, Santa Cruz',
    observaciones: 'Cancelada: se hizo en otro horario con el taller central.',
    created_at: '2026-10-16T09:00:00',
    detalles: [{ id: 121, tipo_mantenimiento_id: 4, nombre: 'Llantas', nota: 'Alineación' }],
  },
];

const solicitudes = copiar(INICIAL);
let siguiente = 13;

const conDetalles = (s: SolicitudMantenimiento): SolicitudMantenimiento => s;

export const contarAbiertas = (activoId: unknown) =>
  solicitudes.filter(
    (s) => String(s.activo_id) === String(activoId) && (s.estado === 'PENDIENTE' || s.estado === 'FIRMADA'),
  ).length;

const cambiar = (id: unknown, desde: EstadoSolicitud[], msg: string, cambios: Partial<SolicitudMantenimiento>) => {
  const s = solicitudes.find((x) => String(x.id) === String(id));
  if (!s) return fallar('Solicitud no encontrada');
  if (!desde.includes(s.estado)) return fallar(msg);
  Object.assign(s, cambios);
  return espera(conDetalles(s));
};

export const servidorSolicitudesDemo = {
  listar: (f: { estado?: string; activo_id?: unknown } = {}) =>
    espera(
      solicitudes
        .filter(
          (s) => (!f.estado || s.estado === f.estado) && (!f.activo_id || String(s.activo_id) === String(f.activo_id)),
        )
        .sort((a, b) => b.created_at.localeCompare(a.created_at)),
    ),
  obtener: (id: unknown) => {
    const s = solicitudes.find((x) => String(x.id) === String(id));
    return s ? espera(s) : fallar('Solicitud no encontrada');
  },
  miSolicitudes: () =>
    solicitudes
      .filter((s) => s.comercial_id === COMERCIAL_DEMO.id)
      .sort((a, b) => b.created_at.localeCompare(a.created_at)),
  crear: (
    d: CrearSolicitud,
    datos: {
      placa: string;
      vehiculo: string;
      modelo?: string | null;
      taller?: string;
      direccion?: string | null;
      nombres: Record<string, string>;
    },
  ) => {
    if (
      solicitudes.some(
        (s) => s.comercial_id === COMERCIAL_DEMO.id && ['PENDIENTE', 'FIRMADA', 'RESERVADA'].includes(s.estado),
      )
    ) {
      return fallar('Ya tienes una solicitud en trámite. Espera a que se complete o cancélala.');
    }
    const id = siguiente++;
    const s: SolicitudMantenimiento = {
      id,
      codigo: `SM-${String(id).padStart(5, '0')}`,
      estado: d.es_menor ? 'RESERVADA' : 'PENDIENTE',
      es_menor: d.es_menor,
      activo_id: COMERCIAL_DEMO.vehiculoId,
      placa: datos.placa,
      vehiculo: datos.vehiculo,
      modelo: datos.modelo,
      comercial_id: COMERCIAL_DEMO.id,
      comercial: COMERCIAL_DEMO.nombre,
      kilometraje: d.kilometraje,
      es_rutinario: d.es_rutinario,
      es_reparacion: d.es_reparacion,
      taller_id: d.taller_id,
      taller: datos.taller,
      taller_direccion: datos.direccion,
      observaciones: d.observaciones || null,
      created_at: new Date().toISOString(),
      detalles: d.detalles.map((x, i) => ({
        id: id * 10 + i,
        tipo_mantenimiento_id: x.tipo_mantenimiento_id,
        nombre: datos.nombres[String(x.tipo_mantenimiento_id)],
        nota: x.nota || null,
      })),
    };
    solicitudes.unshift(s);
    return espera(s);
  },
  cancelar: (id: unknown) =>
    cambiar(id, ['PENDIENTE'], 'Solo se puede cancelar una solicitud pendiente', { estado: 'CANCELADA' }),
  reservar: (id: unknown, d: ReservarSolicitud) =>
    cambiar(id, ['FIRMADA'], 'Solo se puede reservar una solicitud firmada', {
      estado: 'RESERVADA',
      fecha_agenda: d.fecha_agenda,
      hora_agenda_inicio: d.hora_agenda_inicio,
      hora_agenda_fin: d.hora_agenda_fin ?? null,
      reservada_at: new Date().toISOString(),
    }),
  agendar: (id: unknown, d: ReservarSolicitud & { firmado_url?: string }) =>
    cambiar(id, ['PENDIENTE', 'FIRMADA'], 'Solo se puede agendar una solicitud pendiente o firmada', {
      estado: 'RESERVADA',
      firmada_at: new Date().toISOString(),
      firmado_url: d.firmado_url ?? null,
      fecha_agenda: d.fecha_agenda,
      hora_agenda_inicio: d.hora_agenda_inicio,
      hora_agenda_fin: d.hora_agenda_fin ?? null,
      reservada_at: new Date().toISOString(),
    }),
  rechazar: (id: unknown, motivo: string) =>
    cambiar(id, ['PENDIENTE', 'FIRMADA', 'RESERVADA'], 'Esta solicitud ya no se puede rechazar', {
      estado: 'RECHAZADA',
      motivo_rechazo: motivo,
    }),
  completar: (id: unknown, actividadId: unknown) =>
    cambiar(id, ['RESERVADA'], 'Reserva la fecha antes de convertirla en mantenimiento', {
      estado: 'COMPLETADA',
      actividad_id: actividadId as number,
    }),
};

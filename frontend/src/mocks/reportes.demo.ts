import type { FilaDetalleCamioneta, GuardarSeguimiento } from '../components/vehiculos/reportes/types';

const copiar = <T>(x: T): T => JSON.parse(JSON.stringify(x));
const espera = <T>(valor: T, ms = 400): Promise<T> => new Promise((r) => setTimeout(() => r(copiar(valor)), ms));

const base = { se_quedo_en_at: null, se_quedo_en: null, observaciones: null, fecha_entrega: null };

const INICIAL: FilaDetalleCamioneta[] = [
  {
    ...base,
    origen: 'MANTENIMIENTO',
    solicitud_id: null,
    actividad_id: 101,
    activo_id: 3,
    placa: '3320-XYZ',
    comercial: 'Ana Pérez',
    estado: 'En taller',
    estado_clave: 'EN_TALLER',
    trabajos: ['Correctivo: Suspensión trasera'],
    nota_comercial: 'Suspensión trasera golpea en baches.',
    taller: 'Frenos y Suspensión Oriente',
    fecha_ingreso: '2026-11-20',
    hora_ingreso: '08:30',
    fecha_entrega: '2026-11-27',
    observaciones: 'Esperando amortiguadores importados.',
    se_quedo_en: 'El jefe aprobó el gasto; confirmar repuesto el jueves.',
    se_quedo_en_at: '2026-11-22T10:00:00',
  },
  {
    ...base,
    origen: 'MANTENIMIENTO',
    solicitud_id: null,
    actividad_id: 102,
    activo_id: 6,
    placa: '5521-GHI',
    comercial: 'Pedro Vargas',
    estado: 'En taller',
    estado_clave: 'EN_TALLER',
    trabajos: ['Cambio de aceite', 'Llantas: Alineado y balanceo'],
    nota_comercial: null,
    taller: 'Toyosa Servicio',
    fecha_ingreso: '2026-11-23',
    hora_ingreso: '07:30',
    fecha_entrega: '2026-11-24',
  },
  {
    ...base,
    origen: 'SOLICITUD',
    solicitud_id: 4,
    actividad_id: null,
    activo_id: 4,
    placa: '4410-PRT',
    comercial: 'María Salvatierra',
    estado: 'Aprobada, aún no ingresa',
    estado_clave: 'RESERVADA',
    trabajos: ['Preventivo'],
    nota_comercial: 'Mantenimiento de los 13.000 km.',
    taller: 'Toyosa Servicio',
    fecha_ingreso: '2026-11-25',
    hora_ingreso: '07:30',
  },
  {
    ...base,
    origen: 'SOLICITUD',
    solicitud_id: 3,
    actividad_id: null,
    activo_id: 3,
    placa: '2210-MNO',
    comercial: 'Luis Mendoza',
    estado: 'Pendiente de aprobación',
    estado_clave: 'FIRMADA',
    trabajos: ['Frenos: Pastillas delanteras', 'Cambio de aceite'],
    nota_comercial: 'Ruido al frenar\nRevisar ventilador del radiador',
    taller: 'Taller Mecánico Central',
    fecha_ingreso: null,
    hora_ingreso: null,
  },
  {
    ...base,
    origen: 'SOLICITUD',
    solicitud_id: 2,
    actividad_id: null,
    activo_id: 2,
    placa: '1987-BCD',
    comercial: 'Carlos Rojas',
    estado: 'Solicitada',
    estado_clave: 'PENDIENTE',
    trabajos: ['Llantas: Alineado y balanceo'],
    nota_comercial: null,
    taller: 'Taller Mecánico Central',
    fecha_ingreso: null,
    hora_ingreso: null,
  },
];

const filas = copiar(INICIAL);

export const reportesDemo = {
  detalleCamionetas: () => espera(filas),
  guardar: (d: GuardarSeguimiento) => {
    const f = filas.find((x) =>
      d.actividad_id
        ? String(x.actividad_id) === String(d.actividad_id)
        : x.origen === 'SOLICITUD' && String(x.solicitud_id) === String(d.solicitud_id),
    );
    if (!f) return Promise.reject(new Error('La solicitud o el mantenimiento ya no existe'));
    const cambio = (f.se_quedo_en ?? null) !== d.se_quedo_en;
    f.fecha_entrega = d.fecha_entrega_estimada;
    f.observaciones = d.observaciones;
    if (cambio) f.se_quedo_en_at = d.se_quedo_en ? new Date().toISOString() : null;
    f.se_quedo_en = d.se_quedo_en;
    return espera(f);
  },
};

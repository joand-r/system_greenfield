import type {
  ActividadDetalle,
  ActividadResumen,
  CerrarActividad,
  CrearBaja,
  CrearEntrega,
  CrearIncidencia,
  CrearMantenimiento,
  CrearPrestamo,
  CrearRevision,
  CrearSiniestro,
  DatosBase,
  ItemCatalogo,
  OpcionesFormulario,
  Persona,
  TipoActividad,
  ValidarMantenimiento,
  VehiculoControl,
} from '../components/vehiculos/types';
import { hoyISO } from '../utils/fecha';

export const fotoDemo = (texto: string, color = '#06402B') =>
  `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="320"><rect width="480" height="320" fill="${color}"/><text x="240" y="170" font-family="Arial" font-size="26" fill="#fff" text-anchor="middle">${texto}</text></svg>`,
  )}`;

const PERSONAL: Persona[] = [
  {
    id: 1,
    nombre: 'Carlos Rojas',
    departamento: 'Ventas',
    cargo: 'Comercial Agroindustria',
    ci: '6521470',
    zona: 'Montero, Warnes, Cotoca',
  },
  {
    id: 2,
    nombre: 'Ana Pérez',
    departamento: 'Ventas',
    cargo: 'Comercial Agroindustria',
    ci: '7014582',
    zona: 'Zona Sur: Cabezas, Charagua',
  },
  {
    id: 3,
    nombre: 'Luis Mendoza',
    departamento: 'Ventas',
    cargo: 'Comercial Senior',
    ci: '5987123',
    zona: 'Zona Norte: Yapacaní, San Carlos',
  },
  {
    id: 4,
    nombre: 'María Salvatierra',
    departamento: 'Gerencia',
    cargo: 'Gerente Comercial',
    ci: '4871236',
    zona: 'Santa Cruz',
  },
  {
    id: 5,
    nombre: 'Jorge Vargas',
    departamento: 'Logística',
    cargo: 'Coordinador de Logística',
    ci: '6120987',
    zona: 'Santa Cruz',
  },
  {
    id: 6,
    nombre: 'Angel Suarez',
    departamento: 'Ventas',
    cargo: 'Desarrollista Técnico Comercial Agroindustria',
    ci: '9772366',
    zona: 'La Planchada, Aguaí, Piraí',
  },
  {
    id: 7,
    nombre: 'Daniela Suárez',
    departamento: 'Ventas',
    cargo: 'Comercial Agroindustria',
    ci: '8023341',
    zona: 'Zona Este: Pailón, San José',
  },
  {
    id: 8,
    nombre: 'Roberto Claure',
    departamento: 'Ventas',
    cargo: 'Comercial Senior',
    ci: '5540219',
    zona: 'Zona Chiquitania',
  },
  {
    id: 9,
    nombre: 'Patricia Egüez',
    departamento: 'Administración',
    cargo: 'Asistente Administrativa',
    ci: '9015567',
    zona: 'Santa Cruz',
  },
  {
    id: 10,
    nombre: 'Marcelo Antelo',
    departamento: 'Ventas',
    cargo: 'Comercial Agroindustria',
    ci: '7311840',
    zona: 'Zona Valles: Samaipata, Vallegrande',
  },
];

const VEHICULOS: VehiculoControl[] = [
  {
    id: 1,
    codigo: 'OC-00012',
    nombre: 'Toyota Hilux 4x4',
    placa: '2845-KLM',
    modelo: 'Hilux 4x4',
    color: 'Blanco',
    anho: 2022,
    tipo_vehiculo: 'Camioneta',
    lugar: 'Oficina Central',
    kilometraje_actual: 41250,
    situacion: 'EN_PRESTAMO',
    comercial_actual: 'Carlos Rojas',
  },
  {
    id: 2,
    codigo: 'AN-00007',
    nombre: 'Nissan Frontier',
    placa: '1987-BCD',
    modelo: 'Frontier',
    color: 'Gris',
    anho: 2021,
    tipo_vehiculo: 'Camioneta',
    lugar: 'Almacén Norte',
    kilometraje_actual: 63810,
    situacion: 'DISPONIBLE',
    comercial_actual: 'Luis Mendoza',
    alertas: [
      {
        tipo: 'KM',
        activo_id: 2,
        servicio: 'Cambio de aceite',
        cada_km: 8000,
        km_base: 55200,
        km_actual: 63810,
        km_recorridos: 8610,
        fecha_base: '2026-06-12',
      },
      {
        tipo: 'REPETIDO',
        activo_id: 2,
        servicio: 'Llantas',
        km_base: 60200,
        fecha_base: '2026-09-20',
        comercial: 'Luis Mendoza',
        solicitud_id: 2,
      },
    ],
  },
  {
    id: 3,
    codigo: 'CS-00003',
    nombre: 'Mitsubishi L200',
    placa: '3320-XYZ',
    modelo: 'L200',
    color: 'Rojo',
    anho: 2020,
    tipo_vehiculo: 'Camioneta',
    lugar: 'Center Santa Cruz',
    kilometraje_actual: 88400,
    situacion: 'EN_TALLER',
    comercial_actual: 'Ana Pérez',
    alertas: [
      {
        tipo: 'KM',
        activo_id: 3,
        servicio: 'Cambio de aceite',
        cada_km: 8000,
        km_base: 70100,
        km_actual: 88400,
        km_recorridos: 18300,
        fecha_base: '2026-04-18',
      },
    ],
  },
  {
    id: 4,
    codigo: 'OC-00020',
    nombre: 'Toyota Land Cruiser',
    placa: '4410-PRT',
    modelo: 'Land Cruiser',
    color: 'Negro',
    anho: 2023,
    tipo_vehiculo: 'Vagoneta',
    lugar: 'Oficina Central',
    kilometraje_actual: 12980,
    situacion: 'DISPONIBLE',
    comercial_actual: 'María Salvatierra',
  },
  {
    id: 5,
    codigo: 'OC-00031',
    nombre: 'Honda XR 150',
    placa: '752-MTO',
    modelo: 'XR 150',
    color: 'Rojo',
    anho: 2022,
    tipo_vehiculo: 'Motocicleta',
    lugar: 'Oficina Central',
    kilometraje_actual: 9100,
    situacion: 'DISPONIBLE',
    comercial_actual: null,
  },
  {
    id: 6,
    codigo: 'OC-00040',
    nombre: 'Toyota Hilux SR',
    placa: '5120-ABC',
    modelo: 'Hilux SR',
    color: 'Blanco',
    anho: 2023,
    tipo_vehiculo: 'Camioneta',
    lugar: 'Oficina Central',
    kilometraje_actual: 52300,
    situacion: 'EN_PRESTAMO',
    comercial_actual: 'Angel Suarez',
    alertas: [
      {
        tipo: 'KM',
        activo_id: 6,
        servicio: 'Cambio de aceite',
        cada_km: 8000,
        km_base: 44100,
        km_actual: 52300,
        km_recorridos: 8200,
        fecha_base: '2026-07-20',
      },
      {
        tipo: 'REPETIDO',
        activo_id: 6,
        servicio: 'Frenos',
        km_base: 49800,
        fecha_base: '2026-10-02',
        comercial: 'Angel Suarez',
        solicitud_id: 7,
      },
    ],
  },
  {
    id: 7,
    codigo: 'AN-00011',
    nombre: 'Ford Ranger XLT',
    placa: '6234-DEF',
    modelo: 'Ranger XLT',
    color: 'Azul',
    anho: 2022,
    tipo_vehiculo: 'Camioneta',
    lugar: 'Almacén Norte',
    kilometraje_actual: 31400,
    situacion: 'DISPONIBLE',
    comercial_actual: 'Daniela Suárez',
  },
  {
    id: 8,
    codigo: 'CS-00008',
    nombre: 'Toyota Hilux Doble Cabina',
    placa: '7345-GHI',
    modelo: 'Hilux DC',
    color: 'Plomo',
    anho: 2019,
    tipo_vehiculo: 'Camioneta',
    lugar: 'Center Santa Cruz',
    kilometraje_actual: 97650,
    situacion: 'EN_TALLER',
    comercial_actual: 'Roberto Claure',
  },
  {
    id: 9,
    codigo: 'OC-00044',
    nombre: 'Suzuki Vitara',
    placa: '8456-JKL',
    modelo: 'Vitara',
    color: 'Verde',
    anho: 2021,
    tipo_vehiculo: 'Vagoneta',
    lugar: 'Oficina Central',
    kilometraje_actual: 22800,
    situacion: 'DISPONIBLE',
    comercial_actual: null,
    alertas: [
      {
        tipo: 'KM',
        activo_id: 9,
        servicio: 'Cambio de aceite',
        cada_km: 8000,
        km_base: 14500,
        km_actual: 22800,
        km_recorridos: 8300,
      },
    ],
  },
  {
    id: 10,
    codigo: 'OC-00045',
    nombre: 'Yamaha YBR 125',
    placa: '9567-MNO',
    modelo: 'YBR 125',
    color: 'Negro',
    anho: 2022,
    tipo_vehiculo: 'Motocicleta',
    lugar: 'Oficina Central',
    kilometraje_actual: 15200,
    situacion: 'DISPONIBLE',
    comercial_actual: 'Jorge Vargas',
  },
];

const ACCESORIOS: ItemCatalogo[] = [
  { id: 10, nombre: 'Llaves', estado: 'ACTIVO', tipo_vehiculo: null, en_acta: true, orden_acta: 1 },
  { id: 2, nombre: 'Gato', estado: 'ACTIVO', tipo_vehiculo: null, en_acta: true, orden_acta: 2 },
  { id: 11, nombre: 'Llave de ruedas', estado: 'ACTIVO', tipo_vehiculo: null, en_acta: true, orden_acta: 3 },
  { id: 4, nombre: 'Triángulos', estado: 'ACTIVO', tipo_vehiculo: null, en_acta: true, orden_acta: 4 },
  { id: 3, nombre: 'Extintor', estado: 'ACTIVO', tipo_vehiculo: null, en_acta: true, orden_acta: 5 },
  { id: 5, nombre: 'Botiquín', estado: 'ACTIVO', tipo_vehiculo: null, en_acta: true, orden_acta: 6 },
  { id: 1, nombre: 'Rueda de auxilio', estado: 'ACTIVO', tipo_vehiculo: null, en_acta: true, orden_acta: 7 },
  { id: 12, nombre: 'Carpa', estado: 'ACTIVO', tipo_vehiculo: null, en_acta: true, orden_acta: 8 },
  { id: 13, nombre: 'Tuercas de seguridad', estado: 'ACTIVO', tipo_vehiculo: null, en_acta: true, orden_acta: 9 },
  { id: 14, nombre: 'Alicate', estado: 'ACTIVO', tipo_vehiculo: null, en_acta: true, orden_acta: 10 },
  { id: 15, nombre: 'Desarmador', estado: 'ACTIVO', tipo_vehiculo: null, en_acta: true, orden_acta: 11 },
  { id: 8, nombre: 'Documentación', estado: 'ACTIVO', tipo_vehiculo: null, en_acta: true, orden_acta: 12 },
  { id: 6, nombre: 'Radio / pantalla', estado: 'ACTIVO', tipo_vehiculo: 'Camioneta' },
  { id: 7, nombre: 'Casco', detalle: 'Certificado', estado: 'ACTIVO', tipo_vehiculo: 'Motocicleta' },
  { id: 9, nombre: 'Barra antivuelco', estado: 'INACTIVO', tipo_vehiculo: 'Camioneta' },
];

const TIPOS_MANT: ItemCatalogo[] = [
  { id: 1, nombre: 'Preventivo', detalle: 'Mantenimiento programado según kilometraje', estado: 'ACTIVO' },
  { id: 2, nombre: 'Cambio de aceite', detalle: 'Aceite de motor y filtro', estado: 'ACTIVO' },
  { id: 3, nombre: 'Frenos', detalle: 'Pastillas, discos y líquido de frenos', estado: 'ACTIVO' },
  { id: 4, nombre: 'Llantas', detalle: 'Cambio, alineación y balanceo', estado: 'ACTIVO' },
  { id: 5, nombre: 'Batería', detalle: 'Revisión o cambio de batería', estado: 'ACTIVO' },
  { id: 6, nombre: 'Correctivo', detalle: 'Reparación de una falla', estado: 'ACTIVO' },
];

const TALLERES: ItemCatalogo[] = [
  { id: 1, nombre: 'Taller Mecánico Central', direccion: 'Av. Cristo Redentor #1450, Santa Cruz', estado: 'ACTIVO' },
  { id: 2, nombre: 'Toyosa Servicio', direccion: 'Av. Banzer Km 4, Santa Cruz', estado: 'ACTIVO' },
  { id: 3, nombre: 'Frenos y Suspensión Oriente', direccion: 'Calle Libertad #320, Santa Cruz', estado: 'ACTIVO' },
  { id: 4, nombre: 'Taller El Mecánico', direccion: 'Av. Paraguá #88, Santa Cruz', estado: 'INACTIVO' },
];

const act = (
  a: Partial<ActividadDetalle> &
    Pick<ActividadDetalle, 'id' | 'tipo' | 'activo_id' | 'placa' | 'vehiculo' | 'kilometraje' | 'fecha_inicio'>,
): ActividadDetalle =>
  ({
    codigo: `CV-${String(a.id).padStart(5, '0')}`,
    estado: 'FINALIZADA',
    personal_id: null,
    comercial: null,
    motivo: null,
    total_fotos: a.fotos?.length ?? 0,
    fotos: [],
    created_at: `${a.fecha_inicio}T${a.hora_inicio || '09:00'}:00`,
    ...a,
  }) as ActividadDetalle;

let idFoto = 100;
const fotosDemo = (...fs: [string, string?][]) => fs.map(([t, c]) => ({ id: ++idFoto, url: fotoDemo(t, c) }));

const ACTIVIDADES: ActividadDetalle[] = [
  act({
    id: 1,
    tipo: 'PRESTAMO',
    estado: 'EN_CURSO',
    activo_id: 1,
    placa: '2845-KLM',
    vehiculo: 'Toyota Hilux 4x4',
    personal_id: 1,
    comercial: 'Carlos Rojas',
    kilometraje: 41250,
    motivo: 'Visita a clientes de la zona norte.',
    fecha_inicio: '2026-11-14',
    hora_inicio: '09:30',
    fecha_fin: null,
    hora_fin: null,
    fotos: [
      { id: 1, url: fotoDemo('Frente') },
      { id: 2, url: fotoDemo('Lateral', '#0b5a3c') },
      { id: 3, url: fotoDemo('Parte trasera', '#26352f') },
    ],
  }),
  act({
    id: 2,
    tipo: 'MANTENIMIENTO',
    estado: 'EN_CURSO',
    activo_id: 3,
    placa: '3320-XYZ',
    vehiculo: 'Mitsubishi L200',
    personal_id: 2,
    comercial: 'Ana Pérez',
    kilometraje: 88400,
    fecha_inicio: '2026-11-10',
    hora_inicio: '14:00',
    fecha_fin: null,
    hora_fin: null,
    taller: 'Frenos y Suspensión Oriente',
    taller_id: 3,
    taller_direccion: 'Calle Libertad #320, Santa Cruz',
    observacion: 'Falta confirmar si requiere cambio de discos.',
    validacion: 'PENDIENTE',
    fotos: [
      { id: 11, url: fotoDemo('Ingreso al taller', '#0b5a3c') },
      { id: 12, url: fotoDemo('Pastillas gastadas', '#7a4b1f') },
    ],
    detalles: [
      { id: 1, tipo_mantenimiento_id: 3, nombre: 'Frenos', nota: 'Cambio de pastillas delanteras', realizado: null },
      { id: 2, tipo_mantenimiento_id: 1, nombre: 'Preventivo', nota: 'Revisión general de 90.000 km', realizado: null },
    ],
  }),
  act({
    id: 3,
    tipo: 'PRESTAMO',
    activo_id: 2,
    placa: '1987-BCD',
    vehiculo: 'Nissan Frontier',
    personal_id: 3,
    comercial: 'Luis Mendoza',
    kilometraje: 63400,
    motivo: 'Entrega de pedidos en Montero.',
    fecha_inicio: '2026-11-03',
    hora_inicio: '08:15',
    fecha_fin: '2026-11-05',
    hora_fin: '17:40',
    km_devolucion: 63810,
    fotos: [{ id: 4, url: fotoDemo('Lateral derecho') }],
  }),
  act({
    id: 4,
    tipo: 'TRASPASO',
    activo_id: 4,
    placa: '4410-PRT',
    vehiculo: 'Toyota Land Cruiser',
    personal_id: 5,
    comercial: 'Jorge Vargas',
    comercial_nuevo: 'María Salvatierra',
    kilometraje: 12980,
    motivo: 'Asignación a la gerencia comercial.',
    fecha_inicio: '2026-10-28',
    hora_inicio: '11:00',
    fecha_fin: '2026-10-28',
    hora_fin: '11:30',
    fotos: [
      { id: 5, url: fotoDemo('Tablero', '#0f5a3c') },
      { id: 6, url: fotoDemo('Interior', '#1b6b4a') },
    ],
  }),
  act({
    id: 5,
    tipo: 'MANTENIMIENTO',
    activo_id: 1,
    placa: '2845-KLM',
    vehiculo: 'Toyota Hilux 4x4',
    personal_id: 1,
    comercial: 'Carlos Rojas',
    kilometraje: 40100,
    fecha_inicio: '2026-10-15',
    hora_inicio: '16:20',
    fecha_fin: '2026-10-16',
    hora_fin: '12:00',
    taller: 'Toyosa Servicio',
    taller_id: 2,
    taller_direccion: 'Av. Banzer Km 4, Santa Cruz',
    observacion: 'Se cambió también el filtro de aire.',
    validacion: 'PENDIENTE',
    factura_url: null,
    fotos: [
      { id: 13, url: fotoDemo('Aceite nuevo', '#26352f') },
      { id: 14, url: fotoDemo('Filtro de aire', '#0f5a3c') },
    ],
    detalles: [
      { id: 3, tipo_mantenimiento_id: 2, nombre: 'Cambio de aceite', nota: 'Aceite 15W-40', realizado: null },
      { id: 4, tipo_mantenimiento_id: 1, nombre: 'Preventivo', nota: null, realizado: null },
    ],
  }),
  act({
    id: 6,
    tipo: 'MANTENIMIENTO',
    activo_id: 2,
    placa: '1987-BCD',
    vehiculo: 'Nissan Frontier',
    personal_id: 3,
    comercial: 'Luis Mendoza',
    kilometraje: 60200,
    fecha_inicio: '2026-09-20',
    hora_inicio: '10:00',
    fecha_fin: '2026-09-21',
    hora_fin: '15:00',
    taller: 'Taller Mecánico Central',
    taller_id: 1,
    taller_direccion: 'Av. Cristo Redentor #1450, Santa Cruz',
    validacion: 'VALIDADO',
    factura_url: fotoDemo('Factura 001-2345', '#444'),
    factura_monto: 1250,
    validacion_nota: 'La factura coincide con los trabajos.',
    validado_at: '2026-09-22T10:10:00',
    validado_por_nombre: 'Operadora',
    fotos: [
      { id: 15, url: fotoDemo('Llantas nuevas', '#1b6b4a') },
      { id: 16, url: fotoDemo('Batería', '#26352f') },
      { id: 17, url: fotoDemo('Factura firmada', '#444') },
    ],
    detalles: [
      { id: 5, tipo_mantenimiento_id: 4, nombre: 'Llantas', nota: 'Alineación y balanceo', realizado: true },
      { id: 6, tipo_mantenimiento_id: 5, nombre: 'Batería', nota: null, realizado: true },
    ],
  }),
  act({
    id: 7,
    tipo: 'REVISION',
    activo_id: 4,
    placa: '4410-PRT',
    vehiculo: 'Toyota Land Cruiser',
    personal_id: 4,
    comercial: 'María Salvatierra',
    kilometraje: 12900,
    motivo: 'Revisión mensual de la gerencia.',
    fecha_inicio: '2026-11-01',
    hora_inicio: null,
    fecha_fin: null,
    accesorios: [
      { accesorio_id: 2, nombre: 'Gato', tiene: true },
      { accesorio_id: 3, nombre: 'Extintor', tiene: true },
      { accesorio_id: 4, nombre: 'Triángulos', tiene: false },
      { accesorio_id: 5, nombre: 'Botiquín', tiene: true },
      { accesorio_id: 8, nombre: 'Documentación', tiene: true },
    ],
    fotos: [
      { id: 7, url: fotoDemo('Motor', '#26352f') },
      { id: 8, url: fotoDemo('Llantas', '#0b5a3c') },
    ],
  }),
  act({
    id: 8,
    tipo: 'SINIESTRO',
    activo_id: 2,
    placa: '1987-BCD',
    vehiculo: 'Nissan Frontier',
    personal_id: 3,
    comercial: 'Luis Mendoza',
    kilometraje: 63810,
    fecha_inicio: '2026-11-12',
    hora_inicio: '18:20',
    lugar: 'Av. Banzer y 4.º anillo, Santa Cruz',
    conductor: 'Pedro Gutiérrez',
    conductor_es_comercial: false,
    conductor_licencia: '4587123',
    danio_tercero: true,
    danio_tipo: 'AMBOS',
    danio_descripcion: 'Choque por alcance a un taxi; el taxi golpeó además un poste de alumbrado público.',
    terceros: [{ tipo: 'VEHICULO', conductor_nombre: 'Raúl Cuéllar', licencia: '3321908', placa: '2210-TAX' }],
    fotos: [
      { id: 9, url: fotoDemo('Daño frontal', '#7a1f1f') },
      { id: 10, url: fotoDemo('Poste dañado', '#5b2a2a') },
    ],
  }),
  act({
    id: 9,
    tipo: 'MANTENIMIENTO',
    activo_id: 2,
    placa: '1987-BCD',
    vehiculo: 'Nissan Frontier',
    personal_id: 3,
    comercial: 'Luis Mendoza',
    kilometraje: 55200,
    fecha_inicio: '2026-06-12',
    hora_inicio: '09:00',
    fecha_fin: '2026-06-12',
    hora_fin: '16:30',
    taller: 'Taller Mecánico Central',
    taller_id: 1,
    taller_direccion: 'Av. Cristo Redentor #1450, Santa Cruz',
    validacion: 'VALIDADO',
    factura_url: fotoDemo('Factura 001-1980', '#444'),
    factura_monto: 680,
    validado_at: '2026-06-13T10:00:00',
    validado_por_nombre: 'Operadora',
    fotos: [
      { id: 18, url: fotoDemo('Cambio de aceite', '#0b5a3c') },
      { id: 19, url: fotoDemo('Filtro de aceite', '#26352f') },
      { id: 20, url: fotoDemo('Tablero con km', '#0f5a3c') },
    ],
    detalles: [
      { id: 7, tipo_mantenimiento_id: 2, nombre: 'Cambio de aceite', nota: 'Aceite 15W-40', realizado: true },
      { id: 8, tipo_mantenimiento_id: 1, nombre: 'Preventivo', nota: null, realizado: true },
    ],
  }),
  act({
    id: 10,
    tipo: 'MANTENIMIENTO',
    activo_id: 3,
    placa: '3320-XYZ',
    vehiculo: 'Mitsubishi L200',
    personal_id: 2,
    comercial: 'Ana Pérez',
    kilometraje: 70100,
    fecha_inicio: '2026-04-18',
    hora_inicio: '10:00',
    fecha_fin: '2026-04-18',
    hora_fin: '15:00',
    taller: 'Toyosa Servicio',
    taller_id: 2,
    taller_direccion: 'Av. Banzer Km 4, Santa Cruz',
    validacion: 'VALIDADO',
    factura_url: fotoDemo('Factura 002-0415', '#444'),
    factura_monto: 720,
    validado_at: '2026-04-19T09:30:00',
    validado_por_nombre: 'Operadora',
    fotos: [
      { id: 21, url: fotoDemo('Cambio de aceite', '#0b5a3c') },
      { id: 22, url: fotoDemo('Motor limpio', '#1b6b4a') },
    ],
    detalles: [
      { id: 9, tipo_mantenimiento_id: 2, nombre: 'Cambio de aceite', nota: 'Aceite sintético', realizado: true },
    ],
  }),
  act({
    id: 11,
    tipo: 'REVISION',
    activo_id: 2,
    placa: '1987-BCD',
    vehiculo: 'Nissan Frontier',
    personal_id: 3,
    comercial: 'Luis Mendoza',
    kilometraje: 63500,
    motivo: 'Revisión mensual.',
    fecha_inicio: '2026-10-25',
    hora_inicio: null,
    fecha_fin: null,
    accesorios: [
      { accesorio_id: 2, nombre: 'Gato', tiene: true },
      { accesorio_id: 3, nombre: 'Extintor', tiene: true },
      { accesorio_id: 4, nombre: 'Triángulos', tiene: true },
      { accesorio_id: 5, nombre: 'Botiquín', tiene: false },
    ],
    fotos: [
      { id: 23, url: fotoDemo('Frente', '#0b5a3c') },
      { id: 24, url: fotoDemo('Lateral izquierdo', '#26352f') },
      { id: 25, url: fotoDemo('Llanta de repuesto', '#1b6b4a') },
    ],
  }),
  act({
    id: 12,
    tipo: 'REVISION',
    activo_id: 3,
    placa: '3320-XYZ',
    vehiculo: 'Mitsubishi L200',
    personal_id: 2,
    comercial: 'Ana Pérez',
    kilometraje: 88000,
    motivo: 'Revisión antes de entrar al taller.',
    fecha_inicio: '2026-11-05',
    hora_inicio: null,
    fecha_fin: null,
    fotos: [
      { id: 26, url: fotoDemo('Parte trasera', '#26352f') },
      { id: 27, url: fotoDemo('Suspensión trasera', '#7a4b1f') },
    ],
  }),
  act({
    id: 13,
    tipo: 'MANTENIMIENTO',
    activo_id: 6,
    placa: '5120-ABC',
    vehiculo: 'Toyota Hilux SR',
    personal_id: 6,
    comercial: 'Angel Suarez',
    kilometraje: 44100,
    fecha_inicio: '2026-07-20',
    hora_inicio: '08:30',
    fecha_fin: '2026-07-20',
    hora_fin: '14:00',
    taller: 'Toyosa Servicio',
    taller_id: 2,
    taller_direccion: 'Av. Banzer Km 4, Santa Cruz',
    validacion: 'VALIDADO',
    factura_url: fotoDemo('Factura 002-0720', '#444'),
    factura_monto: 710,
    validado_at: '2026-07-21T09:00:00',
    validado_por_nombre: 'Operadora',
    fotos: fotosDemo(['Cambio de aceite', '#0b5a3c'], ['Filtro nuevo', '#26352f'], ['Tablero con km', '#0f5a3c']),
    detalles: [
      { id: 41, tipo_mantenimiento_id: 2, nombre: 'Cambio de aceite', nota: 'Aceite 5W-30', realizado: true },
      { id: 42, tipo_mantenimiento_id: 1, nombre: 'Preventivo', nota: null, realizado: true },
    ],
  }),
  act({
    id: 14,
    tipo: 'REVISION',
    activo_id: 6,
    placa: '5120-ABC',
    vehiculo: 'Toyota Hilux SR',
    personal_id: 6,
    comercial: 'Angel Suarez',
    kilometraje: 46500,
    motivo: 'Revisión mensual.',
    fecha_inicio: '2026-08-30',
    hora_inicio: null,
    fecha_fin: null,
    accesorios: [
      { accesorio_id: 1, nombre: 'Rueda de auxilio', tiene: true },
      { accesorio_id: 2, nombre: 'Gato', tiene: true },
      { accesorio_id: 3, nombre: 'Extintor', tiene: true },
      { accesorio_id: 5, nombre: 'Botiquín', tiene: true },
    ],
    fotos: fotosDemo(['Frente', '#0b5a3c'], ['Interior', '#1b6b4a']),
  }),
  act({
    id: 15,
    tipo: 'MANTENIMIENTO',
    activo_id: 6,
    placa: '5120-ABC',
    vehiculo: 'Toyota Hilux SR',
    personal_id: 6,
    comercial: 'Angel Suarez',
    kilometraje: 49800,
    fecha_inicio: '2026-10-02',
    hora_inicio: '09:00',
    fecha_fin: '2026-10-03',
    hora_fin: '11:30',
    taller: 'Frenos y Suspensión Oriente',
    taller_id: 3,
    taller_direccion: 'Calle Libertad #320, Santa Cruz',
    observacion: 'Pastillas delanteras al límite; se rectificaron los discos.',
    validacion: 'VALIDADO',
    factura_url: fotoDemo('Factura 003-1102', '#444'),
    factura_monto: 940,
    validado_at: '2026-10-03T16:00:00',
    validado_por_nombre: 'Operadora',
    fotos: fotosDemo(
      ['Pastillas gastadas', '#7a4b1f'],
      ['Discos rectificados', '#26352f'],
      ['Frenos nuevos', '#0b5a3c'],
    ),
    detalles: [
      { id: 43, tipo_mantenimiento_id: 3, nombre: 'Frenos', nota: 'Pastillas y discos delanteros', realizado: true },
    ],
  }),
  act({
    id: 16,
    tipo: 'PRESTAMO',
    estado: 'EN_CURSO',
    activo_id: 6,
    placa: '5120-ABC',
    vehiculo: 'Toyota Hilux SR',
    personal_id: 6,
    comercial: 'Angel Suarez',
    kilometraje: 52300,
    motivo: 'Visita a clientes de Montero y Warnes.',
    fecha_inicio: '2026-11-17',
    hora_inicio: '07:45',
    fecha_fin: null,
    hora_fin: null,
    fotos: fotosDemo(['Frente', '#0b5a3c'], ['Lateral', '#26352f'], ['Parte trasera', '#1b6b4a']),
  }),
  act({
    id: 17,
    tipo: 'SINIESTRO',
    activo_id: 6,
    placa: '5120-ABC',
    vehiculo: 'Toyota Hilux SR',
    personal_id: 6,
    comercial: 'Angel Suarez',
    kilometraje: 47900,
    fecha_inicio: '2026-09-10',
    hora_inicio: '17:10',
    lugar: 'Parqueo del Mercado Los Pozos, Santa Cruz',
    conductor: 'Angel Suarez',
    conductor_es_comercial: true,
    conductor_licencia: '5521478',
    danio_tercero: false,
    danio_descripcion: 'Raspón en el parachoques trasero al maniobrar.',
    fotos: fotosDemo(['Parachoques trasero', '#7a1f1f'], ['Detalle del raspón', '#5b2a2a']),
  }),
  act({
    id: 18,
    tipo: 'TRASPASO',
    activo_id: 7,
    placa: '6234-DEF',
    vehiculo: 'Ford Ranger XLT',
    personal_id: 5,
    comercial: 'Jorge Vargas',
    comercial_nuevo: 'Daniela Suárez',
    kilometraje: 28900,
    motivo: 'Nueva asignación en la zona sur.',
    fecha_inicio: '2026-08-12',
    hora_inicio: '10:00',
    fecha_fin: '2026-08-12',
    hora_fin: '10:20',
    fotos: fotosDemo(['Tablero', '#0f5a3c'], ['Interior', '#1b6b4a']),
  }),
  act({
    id: 19,
    tipo: 'MANTENIMIENTO',
    activo_id: 7,
    placa: '6234-DEF',
    vehiculo: 'Ford Ranger XLT',
    personal_id: 7,
    comercial: 'Daniela Suárez',
    kilometraje: 30100,
    fecha_inicio: '2026-10-20',
    hora_inicio: '09:30',
    fecha_fin: '2026-10-20',
    hora_fin: '15:30',
    taller: 'Taller Mecánico Central',
    taller_id: 1,
    taller_direccion: 'Av. Cristo Redentor #1450, Santa Cruz',
    validacion: 'VALIDADO',
    factura_url: fotoDemo('Factura 001-2410', '#444'),
    factura_monto: 690,
    validado_at: '2026-10-21T10:00:00',
    validado_por_nombre: 'Operadora',
    fotos: fotosDemo(['Cambio de aceite', '#0b5a3c'], ['Filtros', '#26352f']),
    detalles: [
      { id: 44, tipo_mantenimiento_id: 2, nombre: 'Cambio de aceite', nota: 'Aceite 15W-40', realizado: true },
      { id: 45, tipo_mantenimiento_id: 1, nombre: 'Preventivo', nota: 'Revisión de 30.000 km', realizado: true },
    ],
  }),
  act({
    id: 20,
    tipo: 'REVISION',
    activo_id: 7,
    placa: '6234-DEF',
    vehiculo: 'Ford Ranger XLT',
    personal_id: 7,
    comercial: 'Daniela Suárez',
    kilometraje: 31400,
    motivo: 'Revisión mensual.',
    fecha_inicio: '2026-11-10',
    hora_inicio: null,
    fecha_fin: null,
    accesorios: [
      { accesorio_id: 1, nombre: 'Rueda de auxilio', tiene: true },
      { accesorio_id: 3, nombre: 'Extintor', tiene: true },
      { accesorio_id: 4, nombre: 'Triángulos', tiene: true },
      { accesorio_id: 6, nombre: 'Radio / pantalla', tiene: true },
    ],
    fotos: fotosDemo(['Frente', '#0b5a3c'], ['Lateral derecho', '#26352f'], ['Cabina', '#1b6b4a']),
  }),
  act({
    id: 21,
    tipo: 'PRESTAMO',
    activo_id: 7,
    placa: '6234-DEF',
    vehiculo: 'Ford Ranger XLT',
    personal_id: 7,
    comercial: 'Daniela Suárez',
    kilometraje: 30800,
    motivo: 'Entrega de pedidos en Cotoca.',
    fecha_inicio: '2026-11-03',
    hora_inicio: '08:00',
    fecha_fin: '2026-11-06',
    hora_fin: '18:00',
    km_devolucion: 31400,
    fotos: fotosDemo(['Salida', '#0b5a3c'], ['Devolución', '#26352f']),
  }),
  act({
    id: 22,
    tipo: 'MANTENIMIENTO',
    estado: 'EN_CURSO',
    activo_id: 8,
    placa: '7345-GHI',
    vehiculo: 'Toyota Hilux Doble Cabina',
    personal_id: 8,
    comercial: 'Roberto Claure',
    kilometraje: 97650,
    fecha_inicio: '2026-11-18',
    hora_inicio: '08:30',
    fecha_fin: null,
    hora_fin: null,
    taller: 'Taller Mecánico Central',
    taller_id: 1,
    taller_direccion: 'Av. Cristo Redentor #1450, Santa Cruz',
    observacion: 'Se detectó fuga de aceite en el cárter.',
    validacion: 'PENDIENTE',
    fotos: fotosDemo(['Ingreso al taller', '#0b5a3c'], ['Fuga en el cárter', '#7a4b1f']),
    detalles: [
      { id: 46, tipo_mantenimiento_id: 2, nombre: 'Cambio de aceite', nota: null, realizado: null },
      { id: 47, tipo_mantenimiento_id: 6, nombre: 'Correctivo', nota: 'Fuga de aceite en el cárter', realizado: null },
    ],
  }),
  act({
    id: 23,
    tipo: 'MANTENIMIENTO',
    activo_id: 8,
    placa: '7345-GHI',
    vehiculo: 'Toyota Hilux Doble Cabina',
    personal_id: 8,
    comercial: 'Roberto Claure',
    kilometraje: 89200,
    fecha_inicio: '2026-08-14',
    hora_inicio: '09:00',
    fecha_fin: '2026-08-15',
    hora_fin: '12:00',
    taller: 'Toyosa Servicio',
    taller_id: 2,
    taller_direccion: 'Av. Banzer Km 4, Santa Cruz',
    validacion: 'VALIDADO',
    factura_url: fotoDemo('Factura 002-0814', '#444'),
    factura_monto: 2860,
    validado_at: '2026-08-16T09:15:00',
    validado_por_nombre: 'Operadora',
    fotos: fotosDemo(['Llantas nuevas', '#1b6b4a'], ['Batería', '#26352f']),
    detalles: [
      { id: 48, tipo_mantenimiento_id: 4, nombre: 'Llantas', nota: 'Juego de 4', realizado: true },
      { id: 49, tipo_mantenimiento_id: 5, nombre: 'Batería', nota: null, realizado: true },
    ],
  }),
  act({
    id: 24,
    tipo: 'SINIESTRO',
    activo_id: 8,
    placa: '7345-GHI',
    vehiculo: 'Toyota Hilux Doble Cabina',
    personal_id: 8,
    comercial: 'Roberto Claure',
    kilometraje: 92100,
    fecha_inicio: '2026-09-25',
    hora_inicio: '12:40',
    lugar: 'Av. Santos Dumont y 3.er anillo, Santa Cruz',
    conductor: 'Roberto Claure',
    conductor_es_comercial: true,
    conductor_licencia: '4412567',
    danio_tercero: true,
    danio_tipo: 'PRIVADO',
    danio_descripcion: 'Golpe leve en el costado de una vagoneta al cambiar de carril.',
    terceros: [{ tipo: 'VEHICULO', conductor_nombre: 'Mónica Rivero', licencia: '6678123', placa: '3340-VAG' }],
    fotos: fotosDemo(['Costado golpeado', '#7a1f1f'], ['Vehículo del tercero', '#5b2a2a'], ['Lugar del hecho', '#444']),
  }),
  act({
    id: 25,
    tipo: 'REVISION',
    activo_id: 8,
    placa: '7345-GHI',
    vehiculo: 'Toyota Hilux Doble Cabina',
    personal_id: 8,
    comercial: 'Roberto Claure',
    kilometraje: 96000,
    motivo: 'Revisión mensual.',
    fecha_inicio: '2026-10-31',
    hora_inicio: null,
    fecha_fin: null,
    accesorios: [
      { accesorio_id: 1, nombre: 'Rueda de auxilio', tiene: true },
      { accesorio_id: 3, nombre: 'Extintor', tiene: false },
      { accesorio_id: 5, nombre: 'Botiquín', tiene: true },
    ],
    fotos: fotosDemo(['Frente', '#0b5a3c'], ['Tablero', '#0f5a3c']),
  }),
  act({
    id: 26,
    tipo: 'REVISION',
    activo_id: 9,
    placa: '8456-JKL',
    vehiculo: 'Suzuki Vitara',
    personal_id: 5,
    comercial: 'Jorge Vargas',
    kilometraje: 14500,
    motivo: 'Primera revisión al registrar la vagoneta.',
    fecha_inicio: '2026-05-05',
    hora_inicio: null,
    fecha_fin: null,
    accesorios: [
      { accesorio_id: 2, nombre: 'Gato', tiene: true },
      { accesorio_id: 3, nombre: 'Extintor', tiene: true },
      { accesorio_id: 4, nombre: 'Triángulos', tiene: true },
    ],
    fotos: fotosDemo(['Frente', '#1b6b4a'], ['Tablero', '#0f5a3c']),
  }),
  act({
    id: 27,
    tipo: 'REVISION',
    activo_id: 9,
    placa: '8456-JKL',
    vehiculo: 'Suzuki Vitara',
    personal_id: 5,
    comercial: 'Jorge Vargas',
    kilometraje: 22800,
    motivo: 'Revisión previa a nueva asignación.',
    fecha_inicio: '2026-11-12',
    hora_inicio: null,
    fecha_fin: null,
    fotos: fotosDemo(['Lateral izquierdo', '#0b5a3c'], ['Parte trasera', '#26352f']),
  }),
  act({
    id: 28,
    tipo: 'MANTENIMIENTO',
    activo_id: 10,
    placa: '9567-MNO',
    vehiculo: 'Yamaha YBR 125',
    personal_id: 5,
    comercial: 'Jorge Vargas',
    kilometraje: 12000,
    fecha_inicio: '2026-09-05',
    hora_inicio: '10:00',
    fecha_fin: '2026-09-05',
    hora_fin: '13:00',
    taller: 'Taller Mecánico Central',
    taller_id: 1,
    taller_direccion: 'Av. Cristo Redentor #1450, Santa Cruz',
    validacion: 'VALIDADO',
    factura_url: fotoDemo('Factura 001-0905', '#444'),
    factura_monto: 280,
    validado_at: '2026-09-06T09:00:00',
    validado_por_nombre: 'Operadora',
    fotos: fotosDemo(['Cambio de aceite', '#0b5a3c'], ['Cadena lubricada', '#26352f']),
    detalles: [{ id: 50, tipo_mantenimiento_id: 2, nombre: 'Cambio de aceite', nota: null, realizado: true }],
  }),
  act({
    id: 29,
    tipo: 'PRESTAMO',
    activo_id: 10,
    placa: '9567-MNO',
    vehiculo: 'Yamaha YBR 125',
    personal_id: 5,
    comercial: 'Jorge Vargas',
    kilometraje: 14900,
    motivo: 'Entregas de documentos en el centro.',
    fecha_inicio: '2026-11-08',
    hora_inicio: '08:30',
    fecha_fin: '2026-11-09',
    hora_fin: '17:00',
    km_devolucion: 15200,
    fotos: fotosDemo(['Salida', '#0b5a3c'], ['Devolución', '#26352f']),
  }),
];

const entregaDemo = (
  id: number,
  activo: number,
  persona: number,
  fecha: string,
  km: number,
  chasis: string,
): ActividadDetalle => {
  const v = VEHICULOS.find((x) => x.id === activo)!;
  const p = PERSONAL.find((x) => x.id === persona)!;
  return act({
    id,
    tipo: 'ENTREGA',
    estado: 'EN_CURSO',
    activo_id: activo,
    placa: v.placa,
    vehiculo: v.nombre,
    personal_id: persona,
    comercial: p.nombre,
    kilometraje: km,
    motivo: 'Cambio de vehículo',
    fecha_inicio: fecha,
    hora_inicio: '09:00',
    fecha_fin: null,
    hora_fin: null,
    receptor_nombre: p.nombre,
    receptor_ci: p.ci || '',
    receptor_cargo: p.cargo || '',
    receptor_zona: p.zona || '',
    veh_placa: v.placa,
    veh_modelo: v.modelo,
    veh_tipo: v.tipo_vehiculo,
    veh_anho: v.anho,
    veh_chasis: chasis,
    capacidad_carga_kg: v.tipo_vehiculo === 'Motocicleta' ? 150 : 1000,
    cond_funcionamiento: true,
    cond_sin_danos: true,
    cond_fotos: true,
    observaciones: 'Ninguna',
    formato_codigo: 'AC-ADM-01',
    formato_revision: 0,
    firmante_nombre: 'Luis Fernando Arias',
    firmante_cargo: 'Gerente Administrativo y Financiero',
    baja_id: null,
    accesorios: ACCESORIOS.filter((x) => x.en_acta).map((x) => ({
      accesorio_id: x.id,
      nombre: x.nombre,
      tiene: x.nombre !== 'Carpa',
    })),
    fotos: fotosDemo(['Frente', '#0b5a3c'], ['Lateral', '#26352f'], ['Tablero', '#0f5a3c']),
  });
};
ACTIVIDADES.push(
  entregaDemo(301, 1, 1, '2025-03-10', 22000, '8AJFX3CD9L1930011'),
  entregaDemo(302, 2, 3, '2025-06-02', 38000, 'MNTCCUD40N0004821'),
  entregaDemo(303, 3, 2, '2024-11-15', 50200, 'MMBJNKB40LD012345'),
  entregaDemo(304, 4, 4, '2026-10-28', 12980, 'JTMHV05J8P4004455'),
  entregaDemo(305, 6, 6, '2025-09-01', 30100, '8AJFB3CD9P1500912'),
  entregaDemo(306, 7, 7, '2026-08-12', 28900, 'MPBUMFF50NX200671'),
  entregaDemo(307, 8, 8, '2025-01-20', 60500, '8AJFX3CD9K1900388'),
  entregaDemo(308, 10, 5, '2025-10-05', 8700, 'LBPKE1800N0123456'),
);

const copiar = <T>(x: T): T => JSON.parse(JSON.stringify(x));
const espera = <T>(valor: T, ms = 450): Promise<T> => new Promise((r) => setTimeout(() => r(copiar(valor)), ms));
const fallar = (mensaje: string): Promise<never> =>
  new Promise((_, rej) => setTimeout(() => rej(new Error(mensaje)), 450));

const vehiculos = copiar(VEHICULOS);
const actividades = copiar(ACTIVIDADES);
const catalogos: Record<string, ItemCatalogo[]> = {
  accesorios: copiar(ACCESORIOS),
  'tipos-mantenimiento': copiar(TIPOS_MANT),
  talleres: copiar(TALLERES),
};
let siguienteId = 100;

const resumen = (a: ActividadDetalle): ActividadResumen => {
  const {
    fotos,
    km_devolucion,
    conductor_es_comercial,
    conductor_licencia,
    licencia_foto_url,
    danio_tercero,
    danio_tipo,
    danio_descripcion,
    terceros,
    accesorios,
    observacion,
    taller_id,
    taller_direccion,
    factura_url,
    detalle_url,
    acta_firmada_url,
    detalle_revision,
    factura_monto,
    validacion_nota,
    validado_at,
    validado_por_nombre,
    detalles,
    ...r
  } = a;
  return { ...r, total_fotos: fotos.length };
};

const personaNombre = (id: unknown) => PERSONAL.find((c) => String(c.id) === String(id))?.nombre ?? null;
const personaDe = (d: { activo_id: unknown; personal_id?: unknown }) =>
  d.personal_id ?? vehiculoDe(d.activo_id)?.asignado_personal_id ?? null;
const vehiculoDe = (id: unknown) => vehiculos.find((v) => String(v.id) === String(id));
const nombreCat = (cat: string, id: unknown) => catalogos[cat].find((x) => String(x.id) === String(id))?.nombre ?? '';

const recalcular = (activoId: unknown) => {
  const v = vehiculoDe(activoId);
  if (!v) return;
  const propias = actividades.filter((a) => String(a.activo_id) === String(activoId) && a.estado !== 'ANULADA');
  v.kilometraje_actual = Math.max(
    v.kilometraje_actual,
    ...propias.map((a) => Math.max(a.kilometraje, a.km_devolucion ?? 0)),
  );
  const abierta = (t: TipoActividad) => propias.find((a) => a.tipo === t && a.estado === 'EN_CURSO' && !a.fecha_fin);
  const ent = abierta('ENTREGA');
  v.situacion = abierta('MANTENIMIENTO')
    ? 'EN_TALLER'
    : abierta('PRESTAMO')
      ? 'EN_PRESTAMO'
      : ent
        ? 'ASIGNADO'
        : 'DISPONIBLE';
  v.comercial_actual = ent?.receptor_nombre ?? null;
  v.asignado_personal_id = ent?.personal_id ?? null;
  v.asignado_cargo = ent?.receptor_cargo ?? null;
  v.entrega_actual_id = ent?.id ?? null;
  v.asignado_desde = ent?.fecha_inicio ?? null;
  v.disponible_acta = !ent && !abierta('MANTENIMIENTO') && !abierta('PRESTAMO');
};
vehiculos.forEach((v) => recalcular(v.id));

const validar = (
  d: DatosBase & { fecha_inicio?: string; hora_inicio?: string },
  tipo: TipoActividad,
): string | null => {
  const v = vehiculoDe(d.activo_id);
  if (!v) return 'El vehículo no existe';
  if (d.kilometraje < v.kilometraje_actual)
    return `El kilometraje (${d.kilometraje}) no puede ser menor al último registrado (${v.kilometraje_actual})`;
  if ((d.fotos?.length ?? 0) > (tipo === 'REVISION' ? 30 : 10))
    return `Máximo ${tipo === 'REVISION' ? 30 : 10} fotos por actividad`;
  if (tipo !== 'REVISION' && tipo !== 'SINIESTRO') {
    const abierta = actividades.find(
      (a) =>
        String(a.activo_id) === String(d.activo_id) &&
        a.estado === 'EN_CURSO' &&
        !a.fecha_fin &&
        ['PRESTAMO', 'MANTENIMIENTO'].includes(a.tipo),
    );
    if (abierta)
      return `El vehículo ya tiene la actividad ${abierta.codigo} en esas fechas (cierra o devuelve esa primero)`;
  }
  return null;
};

const guardar = (a: ActividadDetalle) => {
  actividades.unshift(a);
  recalcular(a.activo_id);
  return espera(a);
};

const baseActividad = (d: DatosBase, tipo: TipoActividad) => {
  const v = vehiculoDe(d.activo_id)!;
  const id = siguienteId++;
  return {
    id,
    codigo: `CV-${String(id).padStart(5, '0')}`,
    tipo,
    estado: 'EN_CURSO' as const,
    activo_id: d.activo_id,
    placa: v.placa,
    vehiculo: v.nombre,
    personal_id: personaDe(d),
    comercial: personaNombre(personaDe(d)),
    kilometraje: d.kilometraje,
    motivo: d.motivo || null,
    fotos: (d.fotos || []).map((url, i) => ({ id: id * 100 + i, url })),
    total_fotos: d.fotos?.length ?? 0,
    created_at: new Date().toISOString(),
  };
};

export const servidorDemo = {
  buscarVehiculos: (q = '') => {
    const t = q.trim().toLowerCase();
    return espera(
      vehiculos.filter((v) => !t || `${v.placa} ${v.codigo} ${v.modelo} ${v.nombre}`.toLowerCase().includes(t)),
    );
  },
  obtenerVehiculo: (id: unknown) => espera(vehiculoDe(id)!),
  opciones: (): Promise<OpcionesFormulario> =>
    espera({
      accesorios: catalogos.accesorios
        .filter((x) => x.estado === 'ACTIVO')
        .map((x) => ({
          id: x.id,
          nombre: x.nombre,
          tipo_vehiculo: x.tipo_vehiculo,
          detalle: x.detalle,
          en_acta: !!x.en_acta,
          orden_acta: x.orden_acta ?? null,
        }))
        .sort((a, b) => (a.orden_acta ?? 99) - (b.orden_acta ?? 99) || a.nombre.localeCompare(b.nombre)),
      tipos_mantenimiento: catalogos['tipos-mantenimiento']
        .filter((x) => x.estado === 'ACTIVO')
        .map((x) => ({ id: x.id, nombre: x.nombre, detalle: x.detalle })),
      talleres: catalogos.talleres
        .filter((x) => x.estado === 'ACTIVO')
        .map((x) => ({ id: x.id, nombre: x.nombre, direccion: x.direccion || '' })),
      personal: PERSONAL.map((p) => {
        const v = vehiculos.find((x) => String(x.asignado_personal_id) === String(p.id));
        return { ...p, vehiculo_asignado: v?.placa ?? null, vehiculo_asignado_id: v?.id ?? null };
      }),
    }),
  listarActividades: (f: { activo_id?: unknown; tipo?: string; estado?: string; limite?: number } = {}) =>
    espera(
      actividades
        .filter(
          (a) =>
            (!f.activo_id || String(a.activo_id) === String(f.activo_id)) &&
            (!f.tipo || a.tipo === f.tipo) &&
            (!f.estado || a.estado === f.estado),
        )
        .sort((a, b) =>
          `${b.fecha_inicio}${b.hora_inicio || ''}`.localeCompare(`${a.fecha_inicio}${a.hora_inicio || ''}`),
        )
        .map(resumen),
    ),
  obtenerActividad: (id: unknown) => {
    const a = actividades.find((x) => String(x.id) === String(id));
    return a ? espera(a) : fallar('Actividad no encontrada');
  },

  crearPrestamo: async (d: CrearPrestamo) => {
    if (!d.personal_id) return fallar('Selecciona a quién se presta el vehículo');
    const err = validar(d, 'PRESTAMO');
    if (err) return fallar(err);
    return guardar({
      ...baseActividad(d, 'PRESTAMO'),
      fecha_inicio: d.fecha_inicio,
      hora_inicio: d.hora_inicio,
      fecha_fin: d.fecha_fin ?? null,
      hora_fin: d.hora_fin ?? null,
      km_devolucion: null,
    } as ActividadDetalle);
  },
  crearEntrega: async (d: CrearEntrega) => {
    const v = vehiculoDe(d.activo_id);
    if (!v) return fallar('El vehículo no existe');
    if (v.entrega_actual_id)
      return fallar(
        `El vehículo ${v.placa} ya está asignado a ${v.comercial_actual}: dalo de baja antes de entregarlo`,
      );
    if (!v.disponible_acta)
      return fallar(
        `El vehículo ${v.placa} no está disponible (${v.situacion === 'EN_TALLER' ? 'está en el taller' : 'tiene un préstamo abierto'})`,
      );
    if (d.kilometraje < v.kilometraje_actual)
      return fallar(`El kilometraje no puede ser menor al último registrado (${v.kilometraje_actual})`);
    const p = PERSONAL.find((x) => String(x.id) === String(d.personal_id));
    if (!p) return fallar('La persona elegida ya no existe en Personal');
    const otro = vehiculos.find((x) => String(x.asignado_personal_id) === String(p.id));
    if (otro)
      return fallar(`${p.nombre} ya tiene un vehículo asignado (${otro.placa}): dalo de baja antes de entregarle otro`);
    const faltan = catalogos.accesorios.filter(
      (x) => x.en_acta && x.estado === 'ACTIVO' && !d.accesorios.some((i) => String(i.accesorio_id) === String(x.id)),
    );
    if (faltan.length) return fallar(`Marca el checklist completo. Falta: ${faltan.map((x) => x.nombre).join(', ')}`);
    if ((d.fotos?.length ?? 0) > 10) return fallar('Máximo 10 fotos por actividad');
    Object.assign(p, { ci: d.ci.trim(), cargo: d.cargo.trim(), zona: d.zona.trim() });
    const base = baseActividad({ ...d, personal_id: d.personal_id, motivo: 'Entrega de vehículo' }, 'ENTREGA');
    return guardar({
      ...base,
      fecha_inicio: d.fecha,
      hora_inicio: d.hora,
      fecha_fin: null,
      hora_fin: null,
      receptor_nombre: p.nombre,
      receptor_ci: d.ci.trim(),
      receptor_cargo: d.cargo.trim(),
      receptor_zona: d.zona.trim(),
      veh_placa: v.placa,
      veh_modelo: v.modelo,
      veh_tipo: v.tipo_vehiculo,
      veh_anho: v.anho,
      veh_chasis: `CH${String(v.id).padStart(3, '0')}-DEMO`,
      capacidad_carga_kg: d.capacidad_carga_kg,
      cond_funcionamiento: d.cond_funcionamiento,
      cond_sin_danos: d.cond_sin_danos,
      cond_fotos: (d.fotos?.length ?? 0) > 0,
      observaciones: d.observaciones?.trim() || null,
      formato_codigo: 'AC-ADM-01',
      formato_revision: 0,
      firmante_nombre: 'Luis Fernando Arias',
      firmante_cargo: 'Gerente Administrativo y Financiero',
      baja_id: null,
      accesorios: d.accesorios.map((i) => ({
        accesorio_id: i.accesorio_id,
        nombre: nombreCat('accesorios', i.accesorio_id),
        tiene: i.tiene,
      })),
    } as ActividadDetalle);
  },

  subirActaFirmada: async (id: unknown, url: string) => {
    const a = actividades.find((x) => String(x.id) === String(id));
    if (!a || a.tipo !== 'ENTREGA') return fallar('Solo las actas de entrega llevan el acta firmada');
    if (a.estado === 'ANULADA') return fallar('Esta acta está anulada');
    Object.assign(a, { acta_firmada_url: url });
    return espera(a);
  },

  crearBaja: async (d: CrearBaja) => {
    const v = vehiculoDe(d.activo_id);
    if (!v) return fallar('El vehículo no existe');
    const ent = actividades.find((a) => a.id === v.entrega_actual_id);
    if (!ent) return fallar('Este vehículo no tiene una asignación vigente para dar de baja');
    if (v.situacion === 'EN_PRESTAMO')
      return fallar(`El vehículo ${v.placa} tiene un préstamo abierto: registra primero su devolución`);
    if (v.situacion === 'EN_TALLER')
      return fallar(`El vehículo ${v.placa} está en el taller: registra primero su retorno`);
    if (d.kilometraje < v.kilometraje_actual)
      return fallar(`El kilometraje no puede ser menor al último registrado (${v.kilometraje_actual})`);
    if (`${d.fecha}T${d.hora}` < `${ent.fecha_inicio}T${ent.hora_inicio}`)
      return fallar('La baja no puede ser anterior a la entrega');
    const faltan = catalogos.accesorios.filter(
      (x) => x.en_acta && x.estado === 'ACTIVO' && !d.accesorios.some((i) => String(i.accesorio_id) === String(x.id)),
    );
    if (faltan.length) return fallar(`Marca el checklist completo. Falta: ${faltan.map((x) => x.nombre).join(', ')}`);
    const base = baseActividad({ ...d, personal_id: ent.personal_id ?? undefined }, 'BAJA');
    const baja = {
      ...base,
      estado: 'FINALIZADA',
      fecha_inicio: d.fecha,
      hora_inicio: d.hora,
      entrega_id: ent.id,
      entrega_fecha: ent.fecha_inicio,
      receptor_nombre: ent.receptor_nombre,
      receptor_ci: ent.receptor_ci,
      observaciones: d.observaciones?.trim() || null,
      accesorios: d.accesorios.map((i) => ({
        accesorio_id: i.accesorio_id,
        nombre: nombreCat('accesorios', i.accesorio_id),
        tiene: i.tiene,
      })),
    } as ActividadDetalle;
    Object.assign(ent, { fecha_fin: d.fecha, hora_fin: d.hora, estado: 'FINALIZADA', baja_id: baja.id });
    return guardar(baja);
  },
  crearSiniestro: async (d: CrearSiniestro) => {
    const err = validar(d, 'SINIESTRO');
    if (err) return fallar(err);
    if (d.fecha > new Date().toISOString().slice(0, 10)) return fallar('La fecha del siniestro no puede ser futura');
    const conductor = d.conductor_es_comercial ? personaNombre(personaDe(d)) : d.conductor_nombre?.trim();
    if (!conductor) return fallar('Indica el nombre del conductor');
    if (d.danio_tercero && !d.danio_tipo) return fallar('Elige si el daño es público, privado o ambos');
    return guardar({
      ...baseActividad(d, 'SINIESTRO'),
      estado: 'FINALIZADA',
      fecha_inicio: d.fecha,
      hora_inicio: d.hora,
      lugar: d.lugar,
      conductor,
      conductor_es_comercial: d.conductor_es_comercial,
      conductor_licencia: d.conductor_licencia,
      licencia_foto_url: d.licencia_foto_url ?? null,
      danio_tercero: d.danio_tercero,
      danio_tipo: d.danio_tercero ? d.danio_tipo : null,
      danio_descripcion: d.danio_tercero ? (d.danio_descripcion ?? null) : null,
      terceros: d.danio_tercero ? (d.terceros ?? []).map((t) => ({ ...t, placa: t.placa.trim().toUpperCase() })) : [],
    } as ActividadDetalle);
  },
  crearIncidencia: async (d: CrearIncidencia) => {
    const v = vehiculoDe(d.activo_id);
    if (!v) return fallar('La camioneta no existe');
    if (!d.descripcion?.trim()) return fallar('Describe brevemente lo que viste');
    if ((d.fotos?.length ?? 0) > 10) return fallar('Máximo 10 fotos por actividad');
    const ahora = new Date();
    return guardar({
      ...baseActividad(
        { activo_id: d.activo_id, kilometraje: v.kilometraje_actual, motivo: d.descripcion.trim(), fotos: d.fotos },
        'INCIDENCIA',
      ),
      estado: 'FINALIZADA',
      fecha_inicio: d.fecha || hoyISO(),
      hora_inicio: d.hora || ahora.toTimeString().slice(0, 5),
    } as ActividadDetalle);
  },
  crearRevision: async (d: CrearRevision) => {
    const err = validar(d, 'REVISION');
    if (err) return fallar(err);
    if (!d.detalle?.trim()) return fallar('Escribe el detalle de la revisión');
    return guardar({
      ...baseActividad(d, 'REVISION'),
      estado: 'FINALIZADA',
      fecha_inicio: d.fecha,
      hora_inicio: null,
      detalle_revision: d.detalle.trim(),
      accesorios: d.accesorios.map((a) => ({
        accesorio_id: a.accesorio_id,
        nombre: nombreCat('accesorios', a.accesorio_id),
        tiene: a.tiene,
      })),
    } as ActividadDetalle);
  },
  crearMantenimiento: async (d: CrearMantenimiento) => {
    const err = validar(d, 'MANTENIMIENTO');
    if (err) return fallar(err);
    const taller = catalogos.talleres.find((t) => String(t.id) === String(d.taller_id));
    return guardar({
      ...baseActividad(d, 'MANTENIMIENTO'),
      fecha_inicio: d.fecha_inicio,
      hora_inicio: d.hora_inicio,
      fecha_fin: d.fecha_fin ?? null,
      hora_fin: d.hora_fin ?? null,
      taller: taller?.nombre ?? null,
      taller_id: d.taller_id,
      taller_direccion: taller?.direccion ?? null,
      observacion: d.observacion || null,
      validacion: 'PENDIENTE',
      detalles: d.detalles.map((x, i) => ({
        id: siguienteId * 10 + i,
        tipo_mantenimiento_id: x.tipo_mantenimiento_id,
        nombre: nombreCat('tipos-mantenimiento', x.tipo_mantenimiento_id),
        nota: x.nota || null,
        realizado: null,
      })),
    } as ActividadDetalle);
  },

  cerrar: async (id: unknown, d: CerrarActividad) => {
    const a = actividades.find((x) => String(x.id) === String(id));
    if (!a) return fallar('Actividad no encontrada');
    if (a.fecha_inicio > d.fecha_fin) return fallar('La fecha de fin no puede ser anterior al inicio');
    if (d.km_devolucion != null && d.km_devolucion < a.kilometraje)
      return fallar(`El kilometraje (${d.km_devolucion}) no puede ser menor al de salida (${a.kilometraje})`);
    Object.assign(a, {
      fecha_fin: d.fecha_fin,
      hora_fin: d.hora_fin,
      estado: 'FINALIZADA',
      km_devolucion: d.km_devolucion ?? a.km_devolucion,
    });
    recalcular(a.activo_id);
    return espera(a);
  },
  validarMantenimiento: async (id: unknown, d: ValidarMantenimiento) => {
    const a = actividades.find((x) => String(x.id) === String(id));
    if (!a || a.tipo !== 'MANTENIMIENTO') return fallar('Actividad no encontrada');
    if (!a.fecha_fin) return fallar('El mantenimiento aún no ha vuelto: registra la fecha de fin antes de validarlo');
    d.detalles.forEach((x) => {
      const det = a.detalles?.find((y) => String(y.id) === String(x.id));
      if (det) det.realizado = x.realizado;
    });
    Object.assign(a, {
      validacion: d.resultado,
      validacion_nota: d.nota || null,
      factura_url: d.factura_url ?? a.factura_url ?? null,
      detalle_url: d.detalle_url ?? a.detalle_url ?? null,
      factura_monto: d.factura_monto ?? a.factura_monto ?? null,
      validado_at: new Date().toISOString(),
      validado_por_nombre: 'Tú',
    });
    return espera(a);
  },
  anular: async (id: unknown) => {
    const a = actividades.find((x) => String(x.id) === String(id));
    if (!a) return fallar('Actividad no encontrada');
    if (a.tipo === 'BAJA') return fallar('Una baja no se anula: registra una nueva entrega');
    if (a.tipo === 'ENTREGA' && a.baja_id) return fallar('Esta entrega ya tiene una baja: no se puede anular');
    a.estado = 'ANULADA';
    recalcular(a.activo_id);
    return espera(a);
  },

  catalogoListar: (cat: string) => espera(catalogos[cat]),
  catalogoCrear: (cat: string, d: Partial<ItemCatalogo>) => {
    if (
      catalogos[cat].some(
        (x) => x.nombre.toLowerCase() === (d.nombre || '').trim().toLowerCase() && cat !== 'accesorios',
      )
    )
      return fallar('Ya existe un registro con ese nombre');
    const item = { estado: 'ACTIVO', ...d, id: siguienteId++ } as ItemCatalogo;
    catalogos[cat].push(item);
    return espera(item);
  },
  catalogoActualizar: (cat: string, id: unknown, d: Partial<ItemCatalogo>) => {
    const item = catalogos[cat].find((x) => String(x.id) === String(id));
    if (!item) return fallar('No encontrado');
    Object.assign(item, d);
    return espera(item);
  },
  catalogoEliminar: (cat: string, id: unknown) => {
    const usado =
      cat === 'taller' || cat === 'talleres'
        ? actividades.some((a) => String(a.taller_id) === String(id))
        : cat === 'tipos-mantenimiento'
          ? actividades.some((a) => a.detalles?.some((x) => String(x.tipo_mantenimiento_id) === String(id)))
          : actividades.some((a) => a.accesorios?.some((x) => String(x.accesorio_id) === String(id)));
    if (usado)
      return fallar('No se puede eliminar: está usado en actividades. Márcalo como INACTIVO para dejar de usarlo.');
    catalogos[cat] = catalogos[cat].filter((x) => String(x.id) !== String(id));
    return espera({ message: 'Eliminado' });
  },
};

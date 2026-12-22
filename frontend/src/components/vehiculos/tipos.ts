import { VscArrowSwap, VscTools, VscKey, VscChecklist, VscWarning, VscVerified, VscArchive, VscReport } from 'react-icons/vsc';
import type { IconType } from 'react-icons';
import type { EstadoActividad, SituacionVehiculo, TipoActividad, Validacion } from './types';

export interface TipoActividadInfo {
  value: TipoActividad;
  label: string;
  /** "Registrar préstamo" */
  accion: string;
  descripcion: string;
  icono: IconType;
  /** Color de la etiqueta */
  clase: string;
  /** Etiqueta de la persona según la actividad */
  comercialLabel: string;
  /** Tiene periodo (inicio y fin) o solo una fecha */
  conPeriodo: boolean;
  /** Aparece en el botón "Nuevo evento" (el traspaso ya no se crea: ahora es baja + entrega) */
  nuevo: boolean;
  /** Pantalla propia de registro (entrega y baja); si no hay, se usa el formulario general */
  rutaRegistro?: string;
}

export const TIPOS_ACTIVIDAD: TipoActividadInfo[] = [
  {
    value: 'ENTREGA',
    label: 'Entrega',
    accion: 'Acta de entrega',
    descripcion: 'Se asigna una camioneta disponible a una persona, con checklist de accesorios, fotos y acta firmada.',
    icono: VscVerified,
    clase: 'bg-green-100 text-green-800 dark:bg-green-950/40 dark:text-green-400',
    comercialLabel: 'Persona que la recibe',
    conPeriodo: false,
    nuevo: true,
    rutaRegistro: '/admin/panel/vehiculos/control/entrega',
  },
  {
    value: 'BAJA',
    label: 'Baja',
    accion: 'Dar de baja',
    descripcion: 'La persona devuelve la camioneta: checklist, kilometraje y fotos. Queda disponible para una nueva acta.',
    icono: VscArchive,
    clase: 'bg-slate-200 text-slate-700 dark:bg-slate-800/60 dark:text-slate-300',
    comercialLabel: 'Persona que la devuelve',
    conPeriodo: false,
    nuevo: true,
    rutaRegistro: '/admin/panel/vehiculos/control/baja',
  },
  {
    value: 'PRESTAMO',
    label: 'Préstamo',
    accion: 'Registrar préstamo',
    descripcion: 'La camioneta sale prestada a cualquier persona de Personal y vuelve. El fin queda abierto hasta la devolución.',
    icono: VscKey,
    clase: 'bg-sky-100 text-sky-700 dark:bg-sky-950/40 dark:text-sky-400',
    comercialLabel: 'Persona que lo recibe',
    conPeriodo: true,
    nuevo: true,
  },
  {
    value: 'TRASPASO',
    label: 'Traspaso',
    accion: 'Registrar traspaso',
    descripcion: 'Registro antiguo: el vehículo pasaba de un comercial a otro. Ahora se hace con una baja y una nueva entrega.',
    icono: VscArrowSwap,
    clase: 'bg-purple-100 text-purple-700 dark:bg-purple-950/40 dark:text-purple-400',
    comercialLabel: 'Comercial actual',
    conPeriodo: true,
    nuevo: false,
  },
  {
    value: 'REVISION',
    label: 'Revisión',
    accion: 'Registrar revisión',
    descripcion: 'Revisión del vehículo con checklist de accesorios y fotos de las partes.',
    icono: VscChecklist,
    clase: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400',
    comercialLabel: 'Persona asignada',
    conPeriodo: false,
    nuevo: true,
  },
  {
    value: 'MANTENIMIENTO',
    label: 'Mantenimiento',
    accion: 'Registrar mantenimiento',
    descripcion: 'Se arma la solicitud, se imprime y firma, se agenda con el taller y, al volver el vehículo, se valida contra la factura.',
    icono: VscTools,
    clase: 'bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400',
    comercialLabel: 'Persona asignada',
    conPeriodo: true,
    nuevo: true,
    rutaRegistro: '/admin/panel/vehiculos/control/mantenimiento/nuevo',
  },
  {
    value: 'SINIESTRO',
    label: 'Siniestro',
    accion: 'Registrar siniestro',
    descripcion: 'Choque o accidente del vehículo: conductor, lugar, fotos y daño a terceros.',
    icono: VscWarning,
    clase: 'bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-400',
    comercialLabel: 'Persona asignada',
    conPeriodo: false,
    nuevo: true,
  },
  {
    value: 'INCIDENCIA',
    label: 'Incidencia',
    accion: 'Registrar incidencia',
    descripcion: 'Lo que se ve de una camioneta: mal uso, llaves de la movilidad, etc. Solo deja constancia.',
    icono: VscReport,
    clase: 'bg-orange-100 text-orange-700 dark:bg-orange-950/40 dark:text-orange-400',
    comercialLabel: 'Persona asignada',
    conPeriodo: false,
    nuevo: true,
    rutaRegistro: '/admin/panel/vehiculos/control/incidencia',
  },
];

/** Las que se registran con el formulario general (entrega y baja tienen su propia pantalla) */
export const TIPOS_REGISTRABLES = TIPOS_ACTIVIDAD.filter((t) => t.nuevo && !t.rutaRegistro);

/** Las del botón "Nuevo evento" */
export const TIPOS_NUEVO_EVENTO = TIPOS_ACTIVIDAD.filter((t) => t.nuevo);

export const TIPO_DANIO: Record<'PUBLICO' | 'PRIVADO' | 'AMBOS', string> = {
  PUBLICO: 'Daño público',
  PRIVADO: 'Daño privado',
  AMBOS: 'Público y privado',
};

export const getTipoActividad = (t: TipoActividad) => TIPOS_ACTIVIDAD.find((x) => x.value === t)!;

export const ESTADO_ACTIVIDAD: Record<EstadoActividad, { label: string; clase: string }> = {
  EN_CURSO: { label: 'En curso', clase: 'bg-sky-100 text-sky-700 dark:bg-sky-950/40 dark:text-sky-400' },
  FINALIZADA: { label: 'Finalizada', clase: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400' },
  ANULADA: { label: 'Anulada', clase: 'bg-gray-200 text-gray-600 dark:bg-white/10 dark:text-gray-300' },
};

export const SITUACION_VEHICULO: Record<SituacionVehiculo, { label: string; clase: string }> = {
  DISPONIBLE: { label: 'Disponible', clase: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400' },
  ASIGNADO: { label: 'Asignado', clase: 'bg-green-100 text-green-800 dark:bg-green-950/40 dark:text-green-400' },
  EN_PRESTAMO: { label: 'En préstamo', clase: 'bg-sky-100 text-sky-700 dark:bg-sky-950/40 dark:text-sky-400' },
  EN_TALLER: { label: 'En taller', clase: 'bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400' },
};

export const ESTADO_VALIDACION: Record<Validacion, { label: string; clase: string }> = {
  PENDIENTE: { label: 'Por validar', clase: 'bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400' },
  VALIDADO: { label: 'Validado', clase: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400' },
  OBSERVADO: { label: 'Observado', clase: 'bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-400' },
};

export const MAX_FOTOS = 10;
/** La revisión de la camioneta admite más fotos (cada parte del vehículo) */
export const MAX_FOTOS_REVISION = 30;

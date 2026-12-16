import type { TonoFila } from '../../ui/TablaDatos';
import type { EstadoSolicitud } from './types';

export const ESTADO_SOLICITUD: Record<EstadoSolicitud, { label: string; clase: string; ayuda: string }> = {
  PENDIENTE: { label: 'Pendiente', clase: 'bg-amber-500/10 text-amber-700 dark:text-amber-400', ayuda: 'Falta validar la firma y agendar con el taller.' },
  FIRMADA: { label: 'Firmada', clase: 'bg-sky-500/10 text-sky-700 dark:text-sky-400', ayuda: 'Está firmada. Falta agendar con el taller.' },
  RESERVADA: { label: 'Programada', clase: 'bg-violet-500/10 text-violet-700 dark:text-violet-400', ayuda: 'La fecha con el taller ya está definida.' },
  COMPLETADA: { label: 'Completada', clase: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400', ayuda: 'Ya es un mantenimiento registrado.' },
  RECHAZADA: { label: 'Rechazada', clase: 'bg-red-500/10 text-red-700 dark:text-red-400', ayuda: 'No fue aprobada.' },
  CANCELADA: { label: 'Cancelada', clase: 'bg-gray-500/10 text-gray-600 dark:text-gray-300', ayuda: 'La cancelaste antes de ser firmada.' },
};

/** Color de la franja lateral de cada fila, según el estado (el mismo de la insignia) */
export const TONO_SOLICITUD: Record<EstadoSolicitud, TonoFila> = {
  PENDIENTE: 'aviso',
  FIRMADA: 'info',
  RESERVADA: 'primario',
  COMPLETADA: 'ok',
  RECHAZADA: 'peligro',
  CANCELADA: 'neutro',
};

/** Qué le toca hacer al operador en cada estado (texto corto para la bandeja) */
export const SIGUIENTE_SOLICITUD: Partial<Record<EstadoSolicitud, string>> = {
  PENDIENTE: 'Validar la firma y agendar',
  FIRMADA: 'Reservar fecha con el taller',
  RESERVADA: 'Esperar el ingreso al taller',
};

/** Estados en los que la solicitud sigue en trámite (el comercial no puede crear otra) */
export const EN_TRAMITE: EstadoSolicitud[] = ['PENDIENTE', 'FIRMADA', 'RESERVADA'];
/** Estados que esperan una acción del operador (cuentan en la insignia) */
export const ESPERA_OPERADOR: EstadoSolicitud[] = ['PENDIENTE', 'FIRMADA'];

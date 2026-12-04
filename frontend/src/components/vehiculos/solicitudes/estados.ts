import type { EstadoSolicitud } from './types';

export const ESTADO_SOLICITUD: Record<EstadoSolicitud, { label: string; clase: string; ayuda: string }> = {
  PENDIENTE: { label: 'Pendiente', clase: 'bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400', ayuda: 'Falta validar la firma y agendar con el taller.' },
  FIRMADA: { label: 'Firmada', clase: 'bg-sky-100 text-sky-700 dark:bg-sky-950/40 dark:text-sky-400', ayuda: 'Está firmada. Falta agendar con el taller.' },
  RESERVADA: { label: 'Aprobada y programada', clase: 'bg-purple-100 text-purple-700 dark:bg-purple-950/40 dark:text-purple-400', ayuda: 'La fecha con el taller ya está definida.' },
  COMPLETADA: { label: 'Completada', clase: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400', ayuda: 'Ya es un mantenimiento registrado.' },
  RECHAZADA: { label: 'Rechazada', clase: 'bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-400', ayuda: 'No fue aprobada.' },
  CANCELADA: { label: 'Cancelada', clase: 'bg-gray-200 text-gray-600 dark:bg-white/10 dark:text-gray-300', ayuda: 'La cancelaste antes de ser firmada.' },
};

/** Estados en los que la solicitud sigue en trámite (el comercial no puede crear otra) */
export const EN_TRAMITE: EstadoSolicitud[] = ['PENDIENTE', 'FIRMADA', 'RESERVADA'];
/** Estados que esperan una acción del operador (cuentan en la insignia) */
export const ESPERA_OPERADOR: EstadoSolicitud[] = ['PENDIENTE', 'FIRMADA'];

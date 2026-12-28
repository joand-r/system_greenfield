export const CARPETAS_IMAGEN = {
  ACTIVOS: 'greenfield/activos',
  ACTIVIDAD_VEHICULAR: 'greenfield/actividad-vehicular',
  ACTIVIDAD_VEHICULAR_FACTURAS: 'greenfield/actividad-vehicular/facturas',
  ACTIVIDAD_VEHICULAR_LICENCIAS: 'greenfield/actividad-vehicular/licencias',
  ACTIVIDAD_VEHICULAR_SOLICITUDES: 'greenfield/actividad-vehicular/solicitudes',
  PERSONAL: 'agrosem/personal',
  RECEPCION_DOCUMENTOS: 'greenfield/recepcion/documentos',
  TRIALS_CENTERS: 'greenfield/trials/centers',
} as const;

export const CARPETAS_PERMITIDAS: string[] = Object.values(CARPETAS_IMAGEN);

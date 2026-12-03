/**
 * Carpetas de Cloudinary permitidas.
 * Estructura:
 *   greenfield/
 *     activos/
 *     actividad-vehicular/
 *       facturas/
 *       licencias/
 *       solicitudes/
 *   agrosem/
 *     personal/
 *   greenfield/trials/centers/   (imagen del center, hasta 4096 px)
 * Cualquier otra carpeta se rechaza, así nada se sube fuera de esta estructura.
 */
export const CARPETAS_IMAGEN = {
  ACTIVOS: 'greenfield/activos',
  ACTIVIDAD_VEHICULAR: 'greenfield/actividad-vehicular',
  ACTIVIDAD_VEHICULAR_FACTURAS: 'greenfield/actividad-vehicular/facturas',
  ACTIVIDAD_VEHICULAR_LICENCIAS: 'greenfield/actividad-vehicular/licencias',
  ACTIVIDAD_VEHICULAR_SOLICITUDES: 'greenfield/actividad-vehicular/solicitudes',
  PERSONAL: 'agrosem/personal',
  TRIALS_CENTERS: 'greenfield/trials/centers',
} as const;

export const CARPETAS_PERMITIDAS: string[] = Object.values(CARPETAS_IMAGEN);

/** Variables de entorno del frontend (frontend/.env), en un solo lugar. */

/** Base de la API. "/api" usa el proxy de Vite hacia el backend. */
export const API_URL: string = import.meta.env.VITE_API_URL || '/api';

/**
 * Modo demo de Control Vehicular: datos estáticos en memoria para presentar.
 * Para usar el servidor real: VITE_DATOS_DEMO=false en frontend/.env
 */
export const MODO_DEMO: boolean = import.meta.env.VITE_DATOS_DEMO !== 'false';

import { formatFecha } from '../../utils/fecha';
import type { AlertaVehiculo } from './types';

const km = (n?: number | null) => (n ?? 0).toLocaleString('es-BO');

/** Mensaje de una alerta, listo para mostrar */
export const textoAlerta = (a: AlertaVehiculo): string => {
  if (a.tipo === 'KM') {
    const desde = a.fecha_base ? `el último (${formatFecha(a.fecha_base + 'T12:00:00')})` : 'su primer registro';
    return `Toca ${a.servicio.toLowerCase()}: lleva ${km(a.km_recorridos)} km desde ${desde}; se hace cada ${km(a.cada_km)} km.`;
  }
  const cuando = a.fecha_base ? `, el ${formatFecha(a.fecha_base + 'T12:00:00')}` : '';
  const quien = a.comercial ? ` ${a.comercial} lo vuelve a pedir.` : '';
  return `${a.servicio} ya se hizo en el mantenimiento anterior (${km(a.km_base)} km${cuando}).${quien}`;
};

export const tituloAlerta = (a: AlertaVehiculo): string => (a.tipo === 'KM' ? 'Mantenimiento por kilometraje' : 'Servicio repetido');

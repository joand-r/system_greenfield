import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { solicitudService } from '../../services/vehiculos/solicitudes.service';

/**
 * Cuántas solicitudes de mantenimiento esperan al operador (la insignia roja de "Solicitudes" en el menú).
 * Se actualiza cada minuto y al cambiar de pantalla. Si `activo` es falso (la persona no ve Control Vehicular) no consulta nada.
 */
export const useSolicitudesPendientes = (activo: boolean): number => {
  const [cantidad, setCantidad] = useState(0);
  const { pathname } = useLocation();

  useEffect(() => {
    if (!activo) return setCantidad(0);
    let vivo = true;
    solicitudService.cantidadPorAtender().then((n) => vivo && setCantidad(n)).catch(() => undefined);
    return () => {
      vivo = false;
    };
  }, [activo, pathname]);

  useEffect(() => {
    if (!activo) return;
    const t = setInterval(() => solicitudService.cantidadPorAtender().then(setCantidad).catch(() => undefined), 60000);
    return () => clearInterval(t);
  }, [activo]);

  return cantidad;
};

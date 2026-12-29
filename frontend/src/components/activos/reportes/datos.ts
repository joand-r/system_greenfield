import { useEffect, useState } from 'react';
import { activoService } from '../../../services/activos/activo.service';
import { movimientoService } from '../../../services/activos/movimiento.service';
import { useAuth } from '../../../contexts/AuthContext';
import { useToast } from '../../../contexts/ToastContext';
import { mensajeError } from '../../../utils/errores';
import type { DatosActivos } from './armar';

export const useDatosActivos = () => {
  const toast = useToast();
  const { tienePermiso } = useAuth();
  const verActivos = tienePermiso('activos');
  const verMovimientos = tienePermiso('movimientos');
  const [datos, setDatos] = useState<DatosActivos | null>(null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    let vigente = true;
    Promise.all([
      verActivos ? activoService.getAll({ vista: 'todos' }) : Promise.resolve([]),
      verMovimientos ? movimientoService.getAll() : Promise.resolve([]),
    ])
      .then(([activos, movimientos]) => vigente && setDatos({ activos: activos ?? [], movimientos: movimientos ?? [] }))
      .catch(
        (causa) => vigente && toast.error('No se pudieron cargar los datos', mensajeError(causa, 'Intenta de nuevo')),
      )
      .finally(() => vigente && setCargando(false));
    return () => {
      vigente = false;
    };
  }, []);

  return { datos, cargando, verActivos, verMovimientos };
};

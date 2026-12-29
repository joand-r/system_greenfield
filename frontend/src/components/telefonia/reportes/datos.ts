import { useEffect, useState } from 'react';
import { lineaService } from '../../../services/telefonia/linea.service';
import { useAuth } from '../../../contexts/AuthContext';
import { useToast } from '../../../contexts/ToastContext';
import { mensajeError } from '../../../utils/errores';
import type { DatosLineas } from './armar';

export const useDatosLineas = () => {
  const toast = useToast();
  const { tienePermiso } = useAuth();
  const verLineas = tienePermiso('lineas');
  const verCelulares = tienePermiso('celulares') || verLineas;
  const [datos, setDatos] = useState<DatosLineas | null>(null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    let vigente = true;
    Promise.all([
      verLineas ? lineaService.getAll() : Promise.resolve([]),
      verCelulares ? lineaService.getCelulares() : Promise.resolve([]),
    ])
      .then(([lineas, celulares]) => vigente && setDatos({ lineas, celulares }))
      .catch(
        (causa) => vigente && toast.error('No se pudieron cargar los datos', mensajeError(causa, 'Intenta de nuevo')),
      )
      .finally(() => vigente && setCargando(false));
    return () => {
      vigente = false;
    };
  }, []);

  return { datos, cargando, verLineas, verCelulares };
};

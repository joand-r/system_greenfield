import { useEffect, useState } from 'react';
import { activoService, Activo } from '../../services/activos/activo.service';
import { lineaService, Linea, PlanTelefonia, CelularLinea } from '../../services/telefonia/linea.service';
import { lugarService, Lugar } from '../../services/activos/lugar.service';
import { vehiculoService } from '../../services/vehiculos/vehiculos.service';
import type { VehiculoControl } from '../vehiculos/types';

export interface PanelData {
  activos: Activo[];
  lugares: Lugar[];
  lineas: Linea[];
  planes: PlanTelefonia[];
  celulares: CelularLinea[];
  vehiculos: VehiculoControl[];
  cargando: boolean;
  error: string;
}

/** Carga (una vez) los datos que usa el panel. Si una consulta falla, las demás siguen funcionando. */
export const usePanelData = (): PanelData => {
  const [data, setData] = useState<PanelData>({
    activos: [],
    lugares: [],
    lineas: [],
    planes: [],
    celulares: [],
    vehiculos: [],
    cargando: true,
    error: '',
  });

  useEffect(() => {
    let vivo = true;
    (async () => {
      const r = await Promise.allSettled([
        activoService.getAll({ vista: 'servicio' }),
        lugarService.getAll(),
        lineaService.getAll(),
        lineaService.getPlanes(),
        lineaService.getCelulares(),
        vehiculoService.buscarVehiculos(''),
      ]);
      if (!vivo) return;
      const v = <T,>(x: PromiseSettledResult<T>): T | [] => (x.status === 'fulfilled' ? x.value || [] : []);
      setData({
        activos: v(r[0]) as Activo[],
        lugares: v(r[1]) as Lugar[],
        lineas: v(r[2]) as Linea[],
        planes: v(r[3]) as PlanTelefonia[],
        celulares: v(r[4]) as CelularLinea[],
        vehiculos: v(r[5]) as VehiculoControl[],
        cargando: false,
        error: r.every((x) => x.status === 'rejected') ? 'No se pudieron cargar los datos. Revisa la conexión con el servidor.' : '',
      });
    })();
    return () => {
      vivo = false;
    };
  }, []);

  return data;
};

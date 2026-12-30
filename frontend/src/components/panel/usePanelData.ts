import { useEffect, useState } from 'react';
import { activoService, Activo } from '../../services/activos/activo.service';
import { lineaService, Linea, PlanTelefonia, CelularLinea } from '../../services/telefonia/linea.service';
import { lugarService, Lugar } from '../../services/activos/lugar.service';
import { vehiculoService } from '../../services/vehiculos/vehiculos.service';
import type { VehiculoControl } from '../vehiculos/types';
import type { SegmentoKey } from './panel.types';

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

const SEGMENTO_DE_CARGA: SegmentoKey[] = ['activos', 'activos', 'lineas', 'lineas', 'lineas', 'vehiculos'];

export const usePanelData = (solo?: SegmentoKey): PanelData => {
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
    setData((d) => (d.cargando ? d : { ...d, cargando: true }));
    const pide = (i: number) => !solo || SEGMENTO_DE_CARGA[i] === solo;
    (async () => {
      const r = await Promise.allSettled([
        pide(0) ? activoService.getAll({ vista: 'servicio' }) : Promise.resolve([]),
        pide(1) ? lugarService.getAll() : Promise.resolve([]),
        pide(2) ? lineaService.getAll() : Promise.resolve([]),
        pide(3) ? lineaService.getPlanes() : Promise.resolve([]),
        pide(4) ? lineaService.getCelulares() : Promise.resolve([]),
        pide(5) ? vehiculoService.buscarVehiculos('') : Promise.resolve([]),
      ]);
      if (!vivo) return;
      const v = <T>(x: PromiseSettledResult<T>): T | [] => (x.status === 'fulfilled' ? x.value || [] : []);
      setData({
        activos: v(r[0]) as Activo[],
        lugares: v(r[1]) as Lugar[],
        lineas: v(r[2]) as Linea[],
        planes: v(r[3]) as PlanTelefonia[],
        celulares: v(r[4]) as CelularLinea[],
        vehiculos: v(r[5]) as VehiculoControl[],
        cargando: false,
        error: r.filter((_, i) => pide(i)).every((x) => x.status === 'rejected')
          ? 'No se pudieron cargar los datos. Revisa la conexión con el servidor.'
          : '',
      });
    })();
    return () => {
      vivo = false;
    };
  }, [solo]);

  return data;
};

import api from '../api';
import { MODO_DEMO } from '../../config';
import { reportesDemo } from '../../mocks/reportes.demo';
import type { FilaDetalleCamioneta, GuardarSeguimiento } from '../../components/vehiculos/reportes/types';

const dato = <T,>(r: any): T => (r?.data?.data !== undefined ? r.data.data : r.data) as T;

/** Reportes de Control Vehicular. Con MODO_DEMO usa datos en memoria (mocks/reportes.demo.ts). */
export const reportesService = {
  detalleCamionetas: async (): Promise<FilaDetalleCamioneta[]> =>
    MODO_DEMO ? reportesDemo.detalleCamionetas() : dato(await api.get('/control-vehicular/reportes/detalle-camionetas')),

  guardarSeguimiento: async (d: GuardarSeguimiento): Promise<FilaDetalleCamioneta> =>
    MODO_DEMO ? reportesDemo.guardar(d) : dato(await api.put('/control-vehicular/reportes/detalle-camionetas/seguimiento', d)),
};

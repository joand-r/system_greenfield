import api from '../http/api';
import { MODO_DEMO } from '../../config';
import { reportesDemo } from '../../mocks/reportes.demo';
import type { FilaDetalleCamioneta, GuardarSeguimiento } from '../../components/vehiculos/reportes/types';
import { dato } from '../http/dato';

export const reportesService = {
  detalleCamionetas: async (): Promise<FilaDetalleCamioneta[]> =>
    MODO_DEMO
      ? reportesDemo.detalleCamionetas()
      : dato(await api.get('/control-vehicular/reportes/detalle-camionetas')),

  guardarSeguimiento: async (d: GuardarSeguimiento): Promise<FilaDetalleCamioneta> =>
    MODO_DEMO
      ? reportesDemo.guardar(d)
      : dato(await api.put('/control-vehicular/reportes/detalle-camionetas/seguimiento', d)),
};

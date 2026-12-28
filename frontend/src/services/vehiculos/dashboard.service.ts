import api from '../http/api';
import { MODO_DEMO } from '../../config';
import { dashboardVehiculosDemo } from '../../mocks/dashboard.demo';
import type { DashboardVehiculos, FiltroDashboard } from '../../components/vehiculos/dashboard/types';
import { dato } from '../http/dato';

export const dashboardService = {
  vehiculos: async (f: FiltroDashboard): Promise<DashboardVehiculos> => {
    if (MODO_DEMO) return dashboardVehiculosDemo(f);
    const params: Record<string, string | number> = { desde: f.desde, hasta: f.hasta };
    if (f.activo_id) params.activo_id = f.activo_id;
    return dato(await api.get('/dashboard/vehiculos', { params }));
  },
};

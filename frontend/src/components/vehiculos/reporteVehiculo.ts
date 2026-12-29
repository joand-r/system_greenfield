import { vehiculoService } from '../../services/vehiculos/vehiculos.service';
import { solicitudService } from '../../services/vehiculos/solicitudes.service';
import { kilometrajeService } from '../../services/vehiculos/kilometraje.service';
import { generarReporteVehiculoPdf } from './reporteVehiculoPdf';
import { generarReportePersonalizadoPdf } from './reporteVehiculoPersonalizadoPdf';
import type { ItemReportePersonalizado } from './reporteVehiculoPersonalizadoPdf';
import type { SolicitudMantenimiento } from './solicitudes/types';
import type { Id } from './types';

export const descargarReporteVehiculo = async (id: Id): Promise<void> => {
  const [vehiculo, lista, todas, historial] = await Promise.all([
    vehiculoService.obtenerVehiculo(id),
    vehiculoService.listarActividades({ activo_id: id }),
    solicitudService.listar().catch(() => [] as SolicitudMantenimiento[]),
    kilometrajeService.historial(Number(id)).catch(() => null),
  ]);
  const detalles = await Promise.all(lista.map((a) => vehiculoService.obtenerActividad(a.id)));
  await generarReporteVehiculoPdf(
    vehiculo,
    detalles,
    todas.filter((s) => String(s.activo_id) === String(id)),
    (historial?.lecturas ?? []).filter((l) => l.estado !== 'DESCARTADA'),
  );
};

export const descargarReportePersonalizado = async (id: Id, items: ItemReportePersonalizado[]): Promise<void> => {
  const vehiculo = await vehiculoService.obtenerVehiculo(id);
  await generarReportePersonalizadoPdf(vehiculo, items);
};

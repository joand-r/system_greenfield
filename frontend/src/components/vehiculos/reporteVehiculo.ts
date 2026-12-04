import { vehiculoService } from '../../services/vehiculos/vehiculos.service';
import { solicitudService } from '../../services/vehiculos/solicitudes.service';
import { generarReporteVehiculoPdf } from './reporteVehiculoPdf';
import { generarReportePersonalizadoPdf } from './reporteVehiculoPersonalizadoPdf';
import type { ItemReportePersonalizado } from './reporteVehiculoPersonalizadoPdf';
import type { SolicitudMantenimiento } from './solicitudes/types';
import type { Id } from './types';

/** Reúne el historial completo de una camioneta y descarga su PDF */
export const descargarReporteVehiculo = async (id: Id): Promise<void> => {
  const [vehiculo, lista, todas] = await Promise.all([
    vehiculoService.obtenerVehiculo(id),
    vehiculoService.listarActividades({ activo_id: id }),
    solicitudService.listar().catch(() => [] as SolicitudMantenimiento[]),
  ]);
  const detalles = await Promise.all(lista.map((a) => vehiculoService.obtenerActividad(a.id)));
  await generarReporteVehiculoPdf(vehiculo, detalles, todas.filter((s) => String(s.activo_id) === String(id)));
};

/** Descarga un PDF solo con las actividades y fotos elegidas */
export const descargarReportePersonalizado = async (id: Id, items: ItemReportePersonalizado[]): Promise<void> => {
  const vehiculo = await vehiculoService.obtenerVehiculo(id);
  await generarReportePersonalizadoPdf(vehiculo, items);
};

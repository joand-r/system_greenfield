import { solicitudService } from '../services/vehiculos/solicitudes.service';
import { enLinea } from './conexion';

const CADA_MS = 5 * 60 * 1000;
let ultima = 0;
let enCurso = false;

export const precargarSinConexion = async (forzar = false) => {
  if (!enLinea() || enCurso) return;
  if (!forzar && Date.now() - ultima < CADA_MS) return;
  enCurso = true;
  try {
    const mi = await solicitudService.miVehiculo();
    await Promise.all([solicitudService.opciones(), ...mi.vehiculos.map((v) => solicitudService.preparar(v.id))]);
    ultima = Date.now();
  } catch {
    return;
  } finally {
    enCurso = false;
  }
};

import api from '../http/api';
import { MODO_DEMO } from '../../config';
import { servidorSolicitudesDemo as demo, COMERCIAL_DEMO } from '../../mocks/solicitudes.demo';
import { servidorDemo } from '../../mocks/vehiculos.demo';
import { vehiculoService } from './vehiculos.service';
import { EN_TRAMITE, esperaOperador } from '../../components/vehiculos/solicitudes/estados';
import type { Id } from '../../components/vehiculos/types';
import type {
  CrearSolicitud,
  MiVehiculoDatos,
  OpcionesSolicitud,
  PrepararSolicitud,
  ReservarSolicitud,
  SolicitudMantenimiento,
  UltimoMantenimiento,
} from '../../components/vehiculos/solicitudes/types';
import { dato } from '../http/dato';
import { conRespaldo } from '../../offline/respaldo';
import { colaSolicitudes, type PendienteSolicitud } from '../../offline/cola';
import { enLinea, esErrorDeRed } from '../../offline/conexion';

export type ResultadoCrear =
  { enviada: SolicitudMantenimiento; pendiente?: undefined } | { enviada?: undefined; pendiente: PendienteSolicitud };

const ESPERA_ENVIO_MS = 30000;

const OP = '/control-vehicular/solicitudes';

const ultimoMantenimientoDemo = async (activoId: Id): Promise<UltimoMantenimiento | null> => {
  const lista = await servidorDemo.listarActividades({
    activo_id: activoId,
    tipo: 'MANTENIMIENTO',
    estado: 'FINALIZADA',
  });
  if (!lista[0]) return null;
  const m = await servidorDemo.obtenerActividad(lista[0].id);
  return {
    servicio: (m.detalles || []).map((d) => d.nombre).join(', '),
    kilometraje: m.kilometraje,
    proveedor: m.taller || '',
    fecha: m.fecha_inicio,
    tipos_ids: (m.detalles || []).map((d) => d.tipo_mantenimiento_id),
  };
};

export const solicitudService = {
  miVehiculo: async (): Promise<MiVehiculoDatos> => {
    if (!MODO_DEMO) return conRespaldo('mi-vehiculo', async () => dato(await api.get('/mi-vehiculo')));
    const [vehiculo, solicitudes] = await Promise.all([
      servidorDemo.obtenerVehiculo(COMERCIAL_DEMO.vehiculoId),
      Promise.resolve(demo.miSolicitudes()),
    ]);
    return {
      vehiculos: [vehiculo],
      solicitud_activa: solicitudes.find((s) => EN_TRAMITE.includes(s.estado)) ?? null,
      solicitudes,
    };
  },
  opciones: async (): Promise<OpcionesSolicitud> => {
    if (!MODO_DEMO) return conRespaldo('opciones', async () => dato(await api.get('/mi-vehiculo/opciones')));
    const o = await servidorDemo.opciones();
    return { talleres: o.talleres, tipos_mantenimiento: o.tipos_mantenimiento };
  },
  preparar: async (activoId: Id): Promise<PrepararSolicitud> => {
    if (!MODO_DEMO)
      return conRespaldo(`preparar:${activoId}`, async () =>
        dato(await api.get(`/mi-vehiculo/vehiculos/${activoId}/preparar`)),
      );
    const vehiculo = await servidorDemo.obtenerVehiculo(activoId);
    return { vehiculo, ultima: await ultimoMantenimientoDemo(activoId) };
  },
  crear: async (activoId: Id, d: CrearSolicitud): Promise<SolicitudMantenimiento> => {
    if (!MODO_DEMO) return dato(await api.post(`/mi-vehiculo/vehiculos/${activoId}/solicitudes`, d));
    const [v, o] = await Promise.all([servidorDemo.obtenerVehiculo(activoId), servidorDemo.opciones()]);
    const taller = o.talleres.find((t) => String(t.id) === String(d.taller_id));
    const nombres = Object.fromEntries(o.tipos_mantenimiento.map((t) => [String(t.id), t.nombre]));
    return demo.crear(d, {
      placa: v.placa,
      vehiculo: v.nombre,
      modelo: v.modelo,
      taller: taller?.nombre,
      direccion: taller?.direccion,
      nombres,
    });
  },
  crearConRespaldo: async (activoId: Id, placa: string, d: CrearSolicitud): Promise<ResultadoCrear> => {
    if (MODO_DEMO || !colaSolicitudes.disponible()) return { enviada: await solicitudService.crear(activoId, d) };
    const clave = crypto.randomUUID();
    if (!enLinea()) return { pendiente: await colaSolicitudes.encolar(activoId, placa, d, clave) };
    try {
      const enviada = dato<SolicitudMantenimiento>(
        await api.post(`/mi-vehiculo/vehiculos/${activoId}/solicitudes`, d, {
          headers: { 'Idempotency-Key': clave },
          timeoutMs: ESPERA_ENVIO_MS,
        }),
      );
      return { enviada };
    } catch (causa) {
      if (!esErrorDeRed(causa)) throw causa;
      return { pendiente: await colaSolicitudes.encolar(activoId, placa, d, clave) };
    }
  },
  cancelar: async (id: Id): Promise<SolicitudMantenimiento> =>
    MODO_DEMO ? demo.cancelar(id) : dato(await api.put(`/mi-vehiculo/solicitudes/${id}/cancelar`, {})),

  cantidadPorAtender: async (): Promise<number> => {
    if (!MODO_DEMO) return dato<{ cantidad: number }>(await api.get(`${OP}/pendientes/cantidad`)).cantidad;
    return (await demo.listar({})).filter((s) => esperaOperador(s)).length;
  },
  prepararEncargado: async (activoId: Id): Promise<PrepararSolicitud> => {
    if (!MODO_DEMO) return dato(await api.get(`${OP}/vehiculos/${activoId}/preparar`));
    const vehiculo = await servidorDemo.obtenerVehiculo(activoId);
    return { vehiculo, ultima: await ultimoMantenimientoDemo(activoId) };
  },
  crearComoEncargado: async (activoId: Id, d: CrearSolicitud): Promise<SolicitudMantenimiento> => {
    if (!MODO_DEMO) return dato(await api.post(`${OP}/vehiculos/${activoId}`, d));
    const [v, o] = await Promise.all([servidorDemo.obtenerVehiculo(activoId), servidorDemo.opciones()]);
    const taller = o.talleres.find((t) => String(t.id) === String(d.taller_id));
    const nombres = Object.fromEntries(o.tipos_mantenimiento.map((t) => [String(t.id), t.nombre]));
    return demo.crear(d, {
      placa: v.placa,
      vehiculo: v.nombre,
      modelo: v.modelo,
      taller: taller?.nombre,
      direccion: taller?.direccion,
      nombres,
    });
  },
  listar: async (f: { estado?: string; activo_id?: Id } = {}): Promise<SolicitudMantenimiento[]> =>
    MODO_DEMO ? demo.listar(f) : dato(await api.get(OP, { params: f })),
  obtener: async (id: Id): Promise<SolicitudMantenimiento> => {
    if (!MODO_DEMO) return dato(await api.get(`${OP}/${id}`));
    const s = await demo.obtener(id);
    const veh = await servidorDemo.obtenerVehiculo(s.activo_id).catch(() => null);
    const alertas = (veh?.alertas || []).filter((a) => a.tipo === 'KM' || String(a.solicitud_id) === String(id));
    const ultima = await ultimoMantenimientoDemo(s.activo_id);
    return {
      ...s,
      alertas,
      ultima: ultima ??
        s.ultima ?? {
          servicio: 'Cambio de aceite',
          kilometraje: 40100,
          proveedor: 'Toyosa Servicio',
          fecha: '2026-10-15',
          tipos_ids: [2, 1],
        },
    };
  },
  reservar: async (id: Id, d: ReservarSolicitud): Promise<SolicitudMantenimiento> =>
    MODO_DEMO ? demo.reservar(id, d) : dato(await api.put(`${OP}/${id}/reservar`, d)),
  agendar: async (id: Id, d: ReservarSolicitud & { firmado_url?: string }): Promise<SolicitudMantenimiento> => {
    if (!MODO_DEMO) return dato(await api.put(`${OP}/${id}/agendar`, d));
    return demo.agendar(id, d);
  },
  rechazar: async (id: Id, motivo: string): Promise<SolicitudMantenimiento> =>
    MODO_DEMO ? demo.rechazar(id, motivo) : dato(await api.put(`${OP}/${id}/rechazar`, { motivo })),
  convertir: async (id: Id): Promise<SolicitudMantenimiento> => {
    if (!MODO_DEMO) return dato(await api.post(`${OP}/${id}/convertir`, {}));
    const s = await demo.obtener(id);
    if (s.estado !== 'RESERVADA') return demo.completar(id, 0);
    const act = await vehiculoService.crearMantenimiento({
      activo_id: s.activo_id,
      kilometraje: s.kilometraje,
      fecha_inicio: s.fecha_agenda!,
      hora_inicio: s.hora_agenda_inicio!,
      observacion: [
        s.es_rutinario && 'Mantenimiento rutinario',
        s.es_reparacion && 'Reparación',
        s.es_menor && 'Servicio menor',
        s.observaciones,
      ]
        .filter(Boolean)
        .join(' · '),
      taller_id: s.taller_id!,
      detalles: (s.detalles || []).map((d) => ({
        tipo_mantenimiento_id: d.tipo_mantenimiento_id,
        nota: d.nota || undefined,
      })),
    });
    return demo.completar(id, act.id);
  },
};

export default solicitudService;

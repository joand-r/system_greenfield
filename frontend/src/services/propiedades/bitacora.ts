import api from '../http/api';
import { dato } from '../http/dato';
import { MODO_DEMO } from '../../config/env';
import { bitacoraDemo } from '../../mocks/propiedades.bitacora.demo';
import { diaBolivia, type RegistroBitacora } from '../../components/propiedades/dominio/bitacora';

export interface FiltrosBitacora {
  desde: string;
  hasta: string;
  propiedadId?: number | null;
  usuarioId?: number | null;
}

export interface RespuestaBitacora {
  registros: RegistroBitacora[];
  usuarios: { id: number; nombre: string; rol: string }[];
}

export const leerBitacora = async (f: FiltrosBitacora): Promise<RespuestaBitacora> => {
  if (MODO_DEMO) {
    const registros = bitacoraDemo().filter(
      (r) =>
        diaBolivia(r.fecha) >= f.desde &&
        diaBolivia(r.fecha) <= f.hasta &&
        (!f.propiedadId || r.propiedadId === f.propiedadId) &&
        (!f.usuarioId || r.usuarioId === f.usuarioId),
    );
    const m = new Map<number, { id: number; nombre: string; rol: string }>();
    bitacoraDemo().forEach((r) => m.set(r.usuarioId, { id: r.usuarioId, nombre: r.usuario, rol: r.rol }));
    return { registros, usuarios: [...m.values()].sort((a, b) => a.nombre.localeCompare(b.nombre)) };
  }
  const r = await api.get('/propiedades/bitacora', {
    params: {
      desde: f.desde,
      hasta: f.hasta,
      propiedadId: f.propiedadId || undefined,
      usuarioId: f.usuarioId || undefined,
    },
  });
  const d = dato<Partial<RespuestaBitacora> | null>(r);
  return { registros: d?.registros ?? [], usuarios: d?.usuarios ?? [] };
};

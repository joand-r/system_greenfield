import api from '../http/api';
import { servidorDemo } from '../../mocks/vehiculos.demo';
import { MODO_DEMO } from './vehiculos.service';
import type { Id, ItemCatalogo } from '../../components/vehiculos/types';
import { dato } from '../http/dato';

export type CatalogoVehiculo = 'accesorios' | 'tipos-mantenimiento' | 'talleres';

export const crearServicioCatalogo = (catalogo: CatalogoVehiculo) => ({
  getAll: async (): Promise<ItemCatalogo[]> =>
    MODO_DEMO ? servidorDemo.catalogoListar(catalogo) : dato(await api.get(`/${catalogo}`)),
  create: async (d: Partial<ItemCatalogo>): Promise<ItemCatalogo> =>
    MODO_DEMO ? servidorDemo.catalogoCrear(catalogo, d) : dato(await api.post(`/${catalogo}`, d)),
  update: async (id: Id, d: Partial<ItemCatalogo>): Promise<ItemCatalogo> =>
    MODO_DEMO ? servidorDemo.catalogoActualizar(catalogo, id, d) : dato(await api.put(`/${catalogo}/${id}`, d)),
  delete: async (id: Id): Promise<void> =>
    MODO_DEMO
      ? (await servidorDemo.catalogoEliminar(catalogo, id), undefined)
      : dato(await api.delete(`/${catalogo}/${id}`)),
});

export type ServicioCatalogo = ReturnType<typeof crearServicioCatalogo>;

export const accesorioService = crearServicioCatalogo('accesorios');
export const tipoMantenimientoService = crearServicioCatalogo('tipos-mantenimiento');
export const tallerService = crearServicioCatalogo('talleres');

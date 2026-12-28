import api from '../http/api';
import { dato } from '../http/dato';

export interface ItemOficina {
  id: number;
  codigo: string;
  nombre: string;
  categoria: string | null;
  unidad: string;
  stockMinimo: number;
  activo: boolean;
  stock: number;
}

export interface LineaMovimiento {
  itemId: number;
  codigo: string;
  item: string;
  unidad: string;
  cantidad: number;
}

export interface Entrada {
  id: number;
  numero: string;
  fecha: string;
  contactoId: number | null;
  contacto: string | null;
  referencia: string | null;
  nota: string | null;
  anulada: boolean;
  motivoAnulacion: string | null;
  registradoPor: string | null;
  anuladaPor: string | null;
  lineas: LineaMovimiento[];
}

export interface Salida {
  id: number;
  numero: string;
  fecha: string;
  personalId: number;
  entregadoA: string;
  motivo: string | null;
  anulada: boolean;
  motivoAnulacion: string | null;
  registradoPor: string | null;
  anuladaPor: string | null;
  lineas: LineaMovimiento[];
}

export interface ListaMovimientos<T> {
  desde: string;
  hasta: string;
  total: number;
  anuladas: number;
  filas: T[];
}

export interface OpcionesInventario {
  items: ItemOficina[];
  contactos: { id: number; nombre: string; empresa: string | null }[];
  personal: { id: number; nombre: string }[];
  categorias: string[];
  unidades: string[];
}

export interface DatosItem {
  id?: number;
  nombre: string;
  categoria: string;
  unidad: string;
  stockMinimo: number;
}

export interface DatosMovimiento {
  fecha: string;
  lineas: { itemId: number; cantidad: number }[];
  contactoId?: number | null;
  referencia?: string;
  nota?: string;
  personalId?: number | null;
  motivo?: string;
}

const rango = (desde: string, hasta: string) => ({ params: { desde, hasta, porPagina: 100 } });

export const inventarioOficinaService = {
  items: async (): Promise<ItemOficina[]> => dato(await api.get('/recepcion/inventario/items')),
  opciones: async (): Promise<OpcionesInventario> => dato(await api.get('/recepcion/inventario/opciones')),
  guardarItem: async (d: DatosItem): Promise<{ id: number }> =>
    dato(
      d.id != null
        ? await api.put(`/recepcion/inventario/items/${d.id}`, d)
        : await api.post('/recepcion/inventario/items', d),
    ),
  alternarItem: async (id: number): Promise<void> => {
    await api.put(`/recepcion/inventario/items/${id}/alternar`, {});
  },
  entradas: async (desde: string, hasta: string): Promise<ListaMovimientos<Entrada>> =>
    dato(await api.get('/recepcion/inventario/entradas', rango(desde, hasta))),
  salidas: async (desde: string, hasta: string): Promise<ListaMovimientos<Salida>> =>
    dato(await api.get('/recepcion/inventario/salidas', rango(desde, hasta))),
  crearEntrada: async (d: DatosMovimiento): Promise<{ id: number }> =>
    dato(await api.post('/recepcion/inventario/entradas', d)),
  crearSalida: async (d: DatosMovimiento): Promise<{ id: number }> =>
    dato(await api.post('/recepcion/inventario/salidas', d)),
  anularEntrada: async (id: number, motivo: string): Promise<void> => {
    await api.put(`/recepcion/inventario/entradas/${id}/anular`, { motivo });
  },
  anularSalida: async (id: number, motivo: string): Promise<void> => {
    await api.put(`/recepcion/inventario/salidas/${id}/anular`, { motivo });
  },
};

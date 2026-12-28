import api from '../http/api';
import type { Documento } from './documento.service';
import type { ItemOficina } from './inventario.service';
import { dato } from '../http/dato';

export interface DatosReporte {
  desde: string;
  hasta: string;
  hoy: string;
  recortado: boolean;
  documentos: Documento[];
  entradas: {
    id: number;
    numero: string;
    fecha: string;
    contacto: string | null;
    referencia: string | null;
    anulada: boolean;
    itemId: number;
    codigo: string;
    item: string;
    categoria: string | null;
    unidad: string;
    cantidad: number;
  }[];
  salidas: {
    id: number;
    numero: string;
    fecha: string;
    entregadoA: string;
    motivo: string | null;
    anulada: boolean;
    itemId: number;
    codigo: string;
    item: string;
    categoria: string | null;
    unidad: string;
    cantidad: number;
  }[];
  items: ItemOficina[];
  personal: {
    id: number;
    nombre: string;
    departamento: string;
    cargo: string;
    estado: string;
    ci: string | null;
    fechaNacimiento: string | null;
    celularPersonal: string | null;
    celularCorporativo: string | null;
    emergenciaNombre: string | null;
    emergenciaTelefono: string | null;
    carnetVence: string | null;
    licenciaVence: string | null;
    tieneCarnet: boolean;
    tieneLicencia: boolean;
  }[];
  contactos: {
    id: number;
    nombre: string;
    empresa: string | null;
    cargo: string | null;
    categoria: string;
    telefono: string | null;
    telefono2: string | null;
    email: string | null;
    direccion: string | null;
    activo: boolean;
  }[];
}

export interface InicioRecepcion {
  hoy: string;
  puede: { documentos: boolean; inventario: boolean; personal: boolean; contactos: boolean };
  documentos?: { dias: { fecha: string; recibidos: number; enviados: number }[]; ultimos: Documento[] };
  inventario?: {
    entradas: number;
    salidas: number;
    items: number;
    bajoMinimo: number;
    bajo: { id: number; codigo: string; nombre: string; unidad: string; stockMinimo: number; stock: number }[];
    salidasPorDia: { fecha: string; cantidad: number }[];
  };
  personal?: {
    activos: number;
    incompletas: number;
    cumplesTotal: number;
    vencimientosTotal: number;
    cumples: { id: number; nombre: string; cargo: string; fecha: string; dias: number }[];
    vencimientos: { id: number; nombre: string; cargo: string; documento: string; vence: string; dias: number }[];
  };
  contactos?: { total: number; porCategoria: Record<string, number> };
}

export const reporteRecepcionService = {
  inicio: async (): Promise<InicioRecepcion> => dato(await api.get('/recepcion/inicio')),
  datos: async (desde: string, hasta: string): Promise<DatosReporte> =>
    dato(await api.get('/recepcion/reportes', { params: { desde, hasta } })),
};

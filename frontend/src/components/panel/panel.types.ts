import type { IconType } from 'react-icons';

export type SegmentoKey = 'activos' | 'lineas' | 'vehiculos' | 'trials';

export interface Segmento {
  key: SegmentoKey;
  titulo: string;
  descripcion: string;
  icono: IconType;
  rutaGestion?: string;
  gradiente: string;
  agrupaPor: 'Lugares' | 'Planes';
}

export interface TarjetaItem {
  id: string | number;
  titulo: string;
  subtitulo?: string;
  detalle?: string;
  imagen?: string | null;
  estado?: string;
  estadoClase?: string;
  estadoClaseSuperficie?: string;
  grupo: string;
  aviso?: number;
  alerta?: number;
  categoria?: string;
  texto: string;
  onClick?: () => void;
}

export interface TabItem {
  key: string;
  label: string;
  count: number;
}

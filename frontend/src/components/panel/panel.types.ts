import type { IconType } from 'react-icons';

export type SegmentoKey = 'activos' | 'lineas' | 'vehiculos' | 'trials';

export interface Segmento {
  key: SegmentoKey;
  titulo: string;
  descripcion: string;
  icono: IconType;
  /** ruta de la tabla de gestión actual */
  rutaGestion?: string;
  /** gradiente de respaldo cuando no hay imagen */
  gradiente: string;
  /** "Lugares" o "Planes": cómo se agrupa el módulo */
  agrupaPor: 'Lugares' | 'Planes';
}

/** Elemento genérico que se pinta como tarjeta en el panel */
export interface TarjetaItem {
  id: string | number;
  titulo: string;
  subtitulo?: string;
  detalle?: string;
  imagen?: string | null;
  /** texto de la etiqueta de estado */
  estado?: string;
  /** Clases del estado sobre una foto (siempre texto claro) */
  estadoClase?: string;
  /** Clases del estado sobre fondo normal (claro u oscuro según el tema) */
  estadoClaseSuperficie?: string;
  /** clave de la pestaña a la que pertenece (lugar o plan) */
  grupo: string;
  /** Cantidad de avisos pendientes (campana roja), p. ej. solicitudes por atender */
  aviso?: number;
  /** Cantidad de alertas del vehículo (insignia ámbar) */
  alerta?: number;
  /** Segunda clasificación para filtrar (p. ej. la situación de un vehículo) */
  categoria?: string;
  /** texto usado por el buscador */
  texto: string;
  onClick?: () => void;
}

export interface TabItem {
  key: string;
  label: string;
  count: number;
}

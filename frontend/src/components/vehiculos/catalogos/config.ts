import { VscExtensions, VscTools, VscLocation } from 'react-icons/vsc';
import type { IconType } from 'react-icons';
import { accesorioService, tipoMantenimientoService, tallerService } from '../../../services/vehiculos/catalogoVehiculo.service';
import type { ServicioCatalogo } from '../../../services/vehiculos/catalogoVehiculo.service';

export interface CampoCatalogo {
  clave: 'nombre' | 'detalle' | 'tipo_vehiculo' | 'direccion';
  etiqueta: string;
  placeholder?: string;
  requerido?: boolean;
  /** Columna de la tabla */
  columna?: boolean;
  larga?: boolean;
}

export interface ConfigCatalogo {
  titulo: string;
  descripcion: string;
  singular: string;
  icono: IconType;
  servicio: ServicioCatalogo;
  campos: CampoCatalogo[];
  buscar: ('nombre' | 'detalle' | 'tipo_vehiculo' | 'direccion')[];
}

/** Configuración de los 3 catálogos: una sola página y un solo modal los gobiernan */
export const CATALOGOS: Record<'accesorios' | 'tipos-mantenimiento' | 'talleres', ConfigCatalogo> = {
  accesorios: {
    titulo: 'Accesorios',
    descripcion: 'Accesorios que se revisan en cada vehículo según su tipo',
    singular: 'accesorio',
    icono: VscExtensions,
    servicio: accesorioService,
    buscar: ['nombre', 'detalle', 'tipo_vehiculo'],
    campos: [
      { clave: 'nombre', etiqueta: 'Nombre', placeholder: 'Ej: Llanta de repuesto', requerido: true, columna: true },
      { clave: 'tipo_vehiculo', etiqueta: 'Tipo de vehículo', placeholder: 'Ej: Camioneta (vacío = todos)', columna: true },
      { clave: 'detalle', etiqueta: 'Detalle', placeholder: 'Descripción opcional', larga: true, columna: true },
    ],
  },
  'tipos-mantenimiento': {
    titulo: 'Tipos de mantenimiento',
    descripcion: 'Trabajos que se pueden elegir en un mantenimiento',
    singular: 'tipo de mantenimiento',
    icono: VscTools,
    servicio: tipoMantenimientoService,
    buscar: ['nombre', 'detalle'],
    campos: [
      { clave: 'nombre', etiqueta: 'Nombre', placeholder: 'Ej: Cambio de aceite', requerido: true, columna: true },
      { clave: 'detalle', etiqueta: 'Detalle', placeholder: 'Descripción opcional', larga: true, columna: true },
    ],
  },
  talleres: {
    titulo: 'Talleres',
    descripcion: 'Talleres donde se realizan los mantenimientos',
    singular: 'taller',
    icono: VscLocation,
    servicio: tallerService,
    buscar: ['nombre', 'direccion'],
    campos: [
      { clave: 'nombre', etiqueta: 'Nombre', placeholder: 'Ej: Taller Mecánico Central', requerido: true, columna: true },
      { clave: 'direccion', etiqueta: 'Dirección', placeholder: 'Calle, zona, ciudad', requerido: true, columna: true },
    ],
  },
};

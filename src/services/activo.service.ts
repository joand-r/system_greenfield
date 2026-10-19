import api from '../lib/api';

export type TipoActivo = 
  | 'EDIFICACION'
  | 'ELECTRODOMESTICO'
  | 'EQUIPO_CAMPO'
  | 'HERRAMIENTA'
  | 'MUEBLES_OFICINA'
  | 'MUEBLES_HOGAR'
  | 'UTENSILIO_EQUIPAMIENTO'
  | 'EQUIPO_TECNOLOGICO'
  | 'CELULAR'
  | 'VEHICULO'
  | 'MAQUINARIA'
  | 'TERRENO'
  | 'CONTENEDOR'
  | 'EQUIPAMIENTO_ESTACION_SERVICIO'
  | 'EQUIPAMIENTO_VEHICULO';

export type EstadoActivo = 
  | 'NUEVO'
  | 'USADO'
  | 'DISPONIBLE'
  | 'DANADO'
  | 'DONADO'
  | 'VENDIDO'
  | 'TRANSFERIR'
  | 'ASIGNADO'
  | 'DESUSO';

export type TipoConstancia = 
  | 'FACTURA'
  | 'PROFORMA'
  | 'RECIBO';

export type ClasificacionActivo = 
  | 'FIJO'
  | 'MENOR';

export interface Activo {
  id: number;
  nombre: string;
  tipo_activo: TipoActivo;
  clasificacion?: ClasificacionActivo;
  codigo: string;
  serie?: string | null;
  imagen?: string | null;
  estado?: EstadoActivo | null;
  descripcion?: string | null;
  fecha_adquision?: string | null;
  costo_adquision?: number | null;
  tipo_constancia?: TipoConstancia | null;
  nro_constancia?: string | null;
  lugar_id: number;
  marca_id?: number | null;
  proveedor_id?: number | null;
  // Datos relacionados (cuando se obtiene con JOIN)
  lugar_nombre?: string;
  lugar_inicial?: string;
  marca_nombre?: string;
  proveedor_nombre?: string;
  // Datos específicos por tipo
  datos_especificos?: EquipoTecnologico | Celular | Motorizado | Terreno | Contenedor | EquipamientoEstacionServicio | EquipamientoVehiculo | null;
}

export interface EquipoTecnologico {
  activo_id: number;
  modelo?: string | null;
  procesador?: string | null;
  memoria?: string | null;
  capacidad_disco?: string | null;
}

export interface Celular {
  activo_id: number;
  modelo?: string | null;
  procesador?: string | null;
  memoria?: string | null;
  capacidad_disco?: string | null;
  imei_1?: string | null;
  imei_2?: string | null;
  accesorios?: string | null;
  estado_operativo?: string | null;
  fecha_baja?: string | null;
  motivo_baja?: string | null;
}

export interface Motorizado {
  activo_id: number;
  tipo_vehiculo?: string | null;
  modelo?: string | null;
  anho?: number | null;
  motor?: string | null;
  chasis?: string | null;
  color?: string | null;
  placa?: string | null;
}

export interface Terreno {
  activo_id: number;
  folio?: string | null;
  nro_registro?: string | null;
  area?: number | null;
  ubicacion?: string | null;
}

export interface Contenedor {
  activo_id: number;
  tipo_contenedor?: string | null;
  dimensiones?: string | null;
  codigo_identificador?: string | null;
}

export interface EquipamientoEstacionServicio {
  activo_id: number;
  tipo_equipamiento?: string | null;
}

export interface EquipamientoVehiculo {
  activo_id: number;
  tipo_equipamiento?: string | null;
}

export interface CrearActivoDTO {
  nombre: string;
  tipo_activo: TipoActivo;
  clasificacion?: ClasificacionActivo;
  codigo?: string; // Opcional porque se genera automáticamente en el backend
  serie?: string;
  imagen?: string;
  estado?: EstadoActivo;
  descripcion?: string;
  fecha_adquision?: string;
  costo_adquision?: number;
  tipo_constancia?: string;
  nro_constancia?: string;
  lugar_id: number;
  marca_id?: number;
  proveedor_id?: number;
  datos_especificos?: Partial<EquipoTecnologico | Celular | Motorizado | Terreno | Contenedor | EquipamientoEstacionServicio | EquipamientoVehiculo>;
}

// Helper para obtener nombre legible de la clasificación
export const getNombreClasificacion = (clasificacion?: ClasificacionActivo | string): string => {
  if (clasificacion === 'MENOR') return 'Activo Menor';
  return 'Activo Fijo';
};

// Helper para obtener estilo visual de la clasificación
export const getColorClasificacion = (clasificacion?: ClasificacionActivo | string): string => {
  if (clasificacion === 'MENOR') {
    return 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400 border-amber-300 dark:border-amber-700/50';
  }
  return 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-400 border-indigo-300 dark:border-indigo-700/50';
};

// Helper para obtener nombre legible del tipo de activo
export const getNombreTipoActivo = (tipo: TipoActivo): string => {
  const nombres: Record<TipoActivo, string> = {
    EDIFICACION: 'Edificación',
    ELECTRODOMESTICO: 'Electrodoméstico',
    EQUIPO_CAMPO: 'Equipo de Campo',
    HERRAMIENTA: 'Herramienta',
    MUEBLES_OFICINA: 'Muebles de Oficina',
    MUEBLES_HOGAR: 'Muebles de Hogar',
    UTENSILIO_EQUIPAMIENTO: 'Utensilio y Equipamiento',
    EQUIPO_TECNOLOGICO: 'Equipo Tecnológico',
    CELULAR: 'Celular',
    VEHICULO: 'Vehículo',
    MAQUINARIA: 'Maquinaria',
    TERRENO: 'Terreno',
    CONTENEDOR: 'Contenedores',
    EQUIPAMIENTO_ESTACION_SERVICIO: 'Equipamiento para Estación de Servicio',
    EQUIPAMIENTO_VEHICULO: 'Equipamiento para Vehículos',
  };
  return nombres[tipo] || tipo;
};

// Helper para determinar si un tipo de activo es simple o complejo
export const esActivoSimple = (tipo: TipoActivo): boolean => {
  const simples: TipoActivo[] = [
    'EDIFICACION',
    'ELECTRODOMESTICO',
    'EQUIPO_CAMPO',
    'HERRAMIENTA',
    'MUEBLES_OFICINA',
    'MUEBLES_HOGAR',
    'UTENSILIO_EQUIPAMIENTO',
  ];
  return simples.includes(tipo);
};

// Helper para determinar si requiere marca y proveedor
export const requiereMarcaProveedor = (tipo: TipoActivo): boolean => {
  return tipo !== 'TERRENO';
};

// Helper para obtener nombre legible del estado
export const getNombreEstadoActivo = (estado: EstadoActivo): string => {
  const nombres: Record<EstadoActivo, string> = {
    NUEVO: 'Nuevo',
    USADO: 'Usado',
    DISPONIBLE: 'Disponible',
    DANADO: 'Dañado',
    DONADO: 'Donado',
    VENDIDO: 'Vendido',
    TRANSFERIR: 'Por Transferir',
    ASIGNADO: 'Asignado',
    DESUSO: 'En Desuso',
  };
  return nombres[estado] || estado;
};

// Helper para obtener nombre legible del tipo de constancia
export const getNombreTipoConstancia = (tipo: TipoConstancia): string => {
  const nombres: Record<TipoConstancia, string> = {
    FACTURA: 'Factura',
    PROFORMA: 'Proforma',
    RECIBO: 'Recibo',
  };
  return nombres[tipo] || tipo;
};

export const activoService = {
  // Obtener todos los activos
  // vista: 'servicio' (default, excluye bajas) | 'bajas' | 'transferidos' | 'todos'
  getAll: async (params?: { tipo_activo?: TipoActivo; lugar_id?: number; vista?: 'servicio' | 'bajas' | 'transferidos' | 'todos'; clasificacion?: ClasificacionActivo | "" }): Promise<Activo[]> => {
    let endpoint = '/activos';
    if (params) {
      const queryParams = new URLSearchParams();
      if (params.tipo_activo) queryParams.append('tipo_activo', params.tipo_activo);
      if (params.lugar_id) queryParams.append('lugar_id', params.lugar_id.toString());
      if (params.vista) queryParams.append('vista', params.vista);
      if (params.clasificacion) queryParams.append('clasificacion', params.clasificacion);
      if (queryParams.toString()) endpoint += `?${queryParams.toString()}`;
    }
    const response = await api.get(endpoint);
    return response.data;
  },

  // Obtener activo por ID (incluye datos específicos)
  getById: async (id: number): Promise<Activo> => {
    const response = await api.get(`/activos/${id}`);
    return response.data;
  },

  // Crear activo (transacción con tabla hija)
  create: async (data: CrearActivoDTO): Promise<Activo> => {
    const response = await api.post('/activos', data);
    return response.data;
  },

  // Actualizar activo
  update: async (id: number, data: Partial<CrearActivoDTO>): Promise<Activo> => {
    const response = await api.put(`/activos/${id}`, data);
    return response.data;
  },

  // Eliminar activo (cascade elimina datos específicos)
  delete: async (id: number): Promise<void> => {
    await api.delete(`/activos/${id}`);
  },

  // Obtener por tipo específico
  getByTipo: async (tipo_activo: TipoActivo): Promise<Activo[]> => {
    return activoService.getAll({ tipo_activo });
  },

  // Obtener por lugar
  getByLugar: async (lugar_id: number): Promise<Activo[]> => {
    return activoService.getAll({ lugar_id });
  },

  // Obtener próximo código que se generaría para un lugar
  getProximoCodigo: async (lugar_id: number): Promise<string> => {
    const response = await api.get(`/activos/proximo-codigo/${lugar_id}`);
    return response.data.codigo;
  },
};

import api from '../api';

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
  lugar_nombre?: string;
  lugar_inicial?: string;
  marca_nombre?: string;
  proveedor_nombre?: string;
  /** Solo vehículos y maquinaria */
  placa?: string | null;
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
  codigo?: string;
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

export const getNombreClasificacion = (clasificacion?: ClasificacionActivo | string): string => {
  if (clasificacion === 'MENOR') return 'Activo Menor';
  return 'Activo Fijo';
};

export const getColorClasificacion = (clasificacion?: ClasificacionActivo | string): string => {
  if (clasificacion === 'MENOR') {
    return 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400 border-amber-300 dark:border-amber-700/50';
  }
  return 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-400 border-indigo-300 dark:border-indigo-700/50';
};

export const getNombreTipoActivo = (tipo: TipoActivo | string): string => {
  const nombres: Record<string, string> = {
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

export const esActivoSimple = (tipo: TipoActivo | string): boolean => {
  const simples = [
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

export const requiereMarcaProveedor = (tipo: TipoActivo | string): boolean => {
  return tipo !== 'TERRENO';
};

export const getNombreEstadoActivo = (estado: EstadoActivo | string): string => {
  const nombres: Record<string, string> = {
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

export const getNombreTipoConstancia = (tipo: TipoConstancia | string): string => {
  const nombres: Record<string, string> = {
    FACTURA: 'Factura',
    PROFORMA: 'Proforma',
    RECIBO: 'Recibo',
  };
  return nombres[tipo] || tipo;
};

export const activoService = {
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

  obtenerTodos: async (filtros?: {
    tipo_activo?: string;
    lugar_id?: number;
    vista?: string;
    clasificacion?: string;
  }) => {
    const response = await api.get('/activos', { params: filtros });
    return response.data;
  },

  getById: async (id: number): Promise<Activo> => {
    const response = await api.get(`/activos/${id}`);
    return response.data;
  },

  obtenerPorId: async (id: number) => {
    const response = await api.get(`/activos/${id}`);
    return response.data;
  },

  create: async (data: CrearActivoDTO): Promise<Activo> => {
    const response = await api.post('/activos', data);
    return response.data;
  },

  crear: async (datos: Partial<Activo> | CrearActivoDTO) => {
    const response = await api.post('/activos', datos);
    return response.data;
  },

  update: async (id: number, data: Partial<CrearActivoDTO>): Promise<Activo> => {
    const response = await api.put(`/activos/${id}`, data);
    return response.data;
  },

  delete: async (id: number): Promise<void> => {
    await api.delete(`/activos/${id}`);
  },

  eliminar: async (id: number) => {
    const response = await api.delete(`/activos/${id}`);
    return response.data;
  },

  getByTipo: async (tipo_activo: TipoActivo): Promise<Activo[]> => {
    return activoService.getAll({ tipo_activo });
  },

  getByLugar: async (lugar_id: number): Promise<Activo[]> => {
    return activoService.getAll({ lugar_id });
  },

  getProximoCodigo: async (lugar_id: number): Promise<string> => {
    const response = await api.get(`/activos/proximo-codigo/${lugar_id}`);
    return response.data.codigo;
  },

  obtenerProximoCodigo: async (lugarId: number) => {
    const response = await api.get(`/activos/proximo-codigo/${lugarId}`);
    return response.data;
  },
};

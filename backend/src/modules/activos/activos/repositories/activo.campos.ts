const COLUMNAS = [
  'id',
  'nombre',
  'tipo_activo',
  'codigo',
  'serie',
  'imagen',
  'estado',
  'descripcion',
  'fecha_adquisicion AS fecha_adquision',
  'costo_adquisicion AS costo_adquision',
  'tipo_constancia',
  'nro_constancia',
  'lugar_id',
  'marca_id',
  'proveedor_id',
  'clasificacion',
  'cantidad',
];

export const camposActivo = (tabla: string): string => COLUMNAS.map((c) => `${tabla}.${c}`).join(', ');

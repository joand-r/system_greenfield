export type TipoCampo = 'texto' | 'numero' | 'email' | 'estado' | 'ref' | 'opcion';

export interface CampoDef {
  campo: string;
  etiqueta: string;
  tipo: TipoCampo;
  requerido?: boolean;
  max?: number;
  decimales?: number;
  min?: number;
  maxValor?: number;
  ref?: string;
  ayuda?: string;
  valores?: { valor: string; etiqueta: string }[];
  mayusculas?: boolean;
  soloFormulario?: boolean;
}

export interface CatalogoDef {
  clave: string;
  permiso: string;
  titulo: string;
  singular: string;
  descripcion: string;
  tabla: string;
  orden: string;
  campos: CampoDef[];
  padre?: { clave: string; fk: string };
  hijo?: string;
  femenino?: boolean;
  duplicado?: string;
  hijosEnCascada?: boolean;
  extras?: { campo: string; etiqueta: string; sql: string }[];
  usos?: string[];
}

const ESTADO: CampoDef = { campo: 'estado', etiqueta: 'Estado', tipo: 'estado' };

export const CATALOGOS: CatalogoDef[] = [
  {
    clave: 'clientes',
    permiso: 'clientes',
    titulo: 'Clientes',
    singular: 'cliente',
    descripcion: 'Clientes y empresas.',
    tabla: 'cliente',
    orden: 'nombre',
    campos: [
      { campo: 'nombre', etiqueta: 'Cliente', tipo: 'texto', requerido: true, max: 255 },
      { campo: 'documento', etiqueta: 'NIT / C.I.', tipo: 'texto', max: 50 },
      { campo: 'telefono', etiqueta: 'Teléfono', tipo: 'texto', max: 30 },
      { campo: 'email', etiqueta: 'Correo', tipo: 'email', max: 255 },
      { campo: 'direccion', etiqueta: 'Dirección', tipo: 'texto', max: 255, soloFormulario: true },
      ESTADO,
    ],
  },
];

export const catalogoPorClave = (clave: string) => CATALOGOS.find((c) => c.clave === clave);

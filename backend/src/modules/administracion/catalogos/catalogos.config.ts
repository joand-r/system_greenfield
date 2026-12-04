/**
 * Catálogos de cada módulo, descritos como datos. Con esto el backend valida y guarda, y la pantalla
 * (una sola, genérica) arma la tabla y el formulario. Para sumar un catálogo se agrega una entrada aquí y
 * una opción en el menú; no hace falta escribir controlador ni página nueva.
 *
 * Las columnas y tablas de este archivo son las únicas que se usan en el SQL: nada viene del cliente.
 */
export type TipoCampo = 'texto' | 'numero' | 'email' | 'estado' | 'ref' | 'opcion';

export interface CampoDef {
  campo: string;
  etiqueta: string;
  tipo: TipoCampo;
  requerido?: boolean;
  /** texto: largo máximo */
  max?: number;
  /** numero: decimales (0 = entero) y límites */
  decimales?: number;
  min?: number;
  maxValor?: number;
  /** ref: consulta que devuelve (id, nombre) */
  ref?: string;
  ayuda?: string;
  /** opcion: valores permitidos (lo que se guarda y lo que se muestra) */
  valores?: { valor: string; etiqueta: string }[];
  /** texto: se guarda en mayúsculas */
  mayusculas?: boolean;
  /** no se muestra como columna de la tabla */
  soloFormulario?: boolean;
}

export interface CatalogoDef {
  clave: string;
  /** permiso (clave de módulo) que se necesita para verlo y editarlo */
  permiso: string;
  titulo: string;
  singular: string;
  descripcion: string;
  tabla: string;
  orden: string;
  campos: CampoDef[];
  /** este catálogo cuelga de otro (variedades de un cultivo): campo que apunta al padre */
  padre?: { clave: string; fk: string };
  /** catálogo que cuelga de este */
  hijo?: string;
  /** el nombre es femenino (una unidad, una variedad): ajusta los mensajes */
  femenino?: boolean;
  /** mensaje cuando el registro ya existe (por defecto "Ya existe un <singular> con ese nombre") */
  duplicado?: string;
  /** borrar el padre borra sus hijos (si no, hay que vaciarlo antes) */
  hijosEnCascada?: boolean;
  /** columnas calculadas solo para mostrar: `sql` puede usar `t.id` */
  extras?: { campo: string; etiqueta: string; sql: string }[];
  /** consultas que, si devuelven fila, impiden borrar (se usa $1 = id) */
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

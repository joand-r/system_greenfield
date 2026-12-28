export type TipoPersonal = 'GREENFIELD' | 'EXTERNO' | 'FAMILIA';

export const PERMISO_FAMILIA = 'rec_personal_familia';

export const ETIQUETA_TIPO: Record<TipoPersonal, string> = {
  GREENFIELD: 'Greenfield',
  EXTERNO: 'Externo',
  FAMILIA: 'Familia',
};

export const ETIQUETA_TIPO_PLURAL: Record<TipoPersonal, string> = {
  GREENFIELD: 'Greenfield',
  EXTERNO: 'Externos',
  FAMILIA: 'Familia',
};

export const tiposVisibles = (puedeFamilia: boolean): TipoPersonal[] =>
  puedeFamilia ? ['GREENFIELD', 'EXTERNO', 'FAMILIA'] : ['GREENFIELD', 'EXTERNO'];

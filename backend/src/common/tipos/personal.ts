export const TIPOS_PERSONAL = ['GREENFIELD', 'EXTERNO', 'FAMILIA'] as const;

export type TipoPersonal = (typeof TIPOS_PERSONAL)[number];

export const PERMISO_FAMILIA = 'rec_personal_familia';

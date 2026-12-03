import { SetMetadata } from '@nestjs/common';

export const MODULO_KEY = 'modulo';
/** Exige que el usuario tenga permiso de ingreso al módulo (clave de la tabla `modulo`). */
export const Modulo = (clave: string) => SetMetadata(MODULO_KEY, clave);

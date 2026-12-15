import { SetMetadata } from '@nestjs/common';

export const MODULO_KEY = 'modulo';
/**
 * Exige que el usuario tenga permiso de ingreso al módulo (clave de la tabla `modulo`).
 * Con varias claves basta tener UNA de ellas (por ejemplo @Modulo('caja_chica', 'caja_ver')).
 */
export const Modulo = (...claves: string[]) => SetMetadata(MODULO_KEY, claves);

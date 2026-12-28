import { SetMetadata } from '@nestjs/common';

export const MODULO_KEY = 'modulo';
export const Modulo = (...claves: string[]) => SetMetadata(MODULO_KEY, claves);

import type { VehiculoInfo } from './types';

export type CategoriaInfo = 'CON_DOCS' | 'SIN_DOCS';

/** Si el vehículo ya tiene documentos cargados o todavía no */
export const categoriaInfo = (v: VehiculoInfo): CategoriaInfo => (v.docs_total ? 'CON_DOCS' : 'SIN_DOCS');
